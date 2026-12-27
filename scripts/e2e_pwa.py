"""Check the production build's PWA manifest, service worker and offline behavior."""
import io
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)
URL = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:4173"
_parsed_url = urlparse(URL)
ORIGIN = f"{_parsed_url.scheme}://{_parsed_url.netloc}"
BASE_PATH = _parsed_url.path if _parsed_url.path.endswith("/") else f"{_parsed_url.path}/"
URL = ORIGIN + BASE_PATH
REPORT = {"steps": []}
CONSOLE_ERRORS = []
REQUEST_URLS = []


def log(message):
    print(message, flush=True)
    REPORT["steps"].append(message)


def main():
    with sync_playwright() as p:
        chrome = sorted(Path.home().glob("AppData/Local/ms-playwright/chromium-*/chrome-win64/chrome.exe"))[-1]
        browser = p.chromium.launch(headless=True, executable_path=str(chrome))
        context = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            locale="zh-CN",
            timezone_id="Asia/Shanghai",
            is_mobile=True,
            has_touch=True,
            service_workers="allow",
        )
        page = context.new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        page.on("console", lambda msg: CONSOLE_ERRORS.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: CONSOLE_ERRORS.append(str(err)))
        page.on("request", lambda request: REQUEST_URLS.append(request.url))

        try:
            # Waiting for "networkidle" is fragile once the SW starts precaching images.
            page.goto(URL, wait_until="domcontentloaded")
            # Pinggy's free tunnel shows a one-time visitor warning page.
            enter = page.get_by_role("button", name="Enter site")
            if enter.count() > 0:
                enter.click()
                page.wait_for_load_state("networkidle")
                log("passed Pinggy visitor warning")
            page.get_by_role("button", name="暂时跳过，先看看").click()
            expect(page.locator(".today-card")).to_contain_text("还没有训练记录")
            log("loaded production build and skipped onboarding")

            # Add one quick record so we can verify IndexedDB/localStorage persistence while offline.
            page.get_by_role("button", name=re.compile("^记录这次训练")).click()
            expect(page.locator(".editor-screen")).to_be_visible()
            page.locator(".part-chip").filter(has_text=re.compile("^胸$")).click()
            page.get_by_role("button", name="保存训练").click()
            page.wait_for_selector(".editor-screen", state="detached")

            page.evaluate("async () => { await navigator.serviceWorker.ready }")
            page.reload(wait_until="networkidle")
            page.wait_for_function("() => !!navigator.serviceWorker.controller")
            log("service worker active and controlling the page")
            REPORT["controller"] = True

            # Manifest checks.
            manifest = page.evaluate(
                """async () => {
                    const r = await fetch(new URL('manifest.webmanifest', document.baseURI));
                    return { status: r.status, body: await r.json() };
                }"""
            )
            data = manifest["body"]
            assert manifest["status"] == 200
            assert data["display"] == "standalone"
            assert data["start_url"] == BASE_PATH and data["scope"] == BASE_PATH, (data["start_url"], data["scope"], BASE_PATH)
            assert data["name"] and data["short_name"]
            assert len(data["icons"]) >= 2
            icon_sizes = []
            for icon in data["icons"]:
                response = page.request.get(ORIGIN + icon["src"])
                assert response.ok, icon
                image = Image.open(io.BytesIO(response.body()))
                icon_sizes.append((icon["src"], image.size, icon.get("purpose", "any")))
                w, h = map(int, icon["sizes"].split("x"))
                assert image.size == (w, h), (icon, image.size)
            assert any(size == (512, 512) for _, size, _ in icon_sizes)
            assert any(size == (192, 192) for _, size, _ in icon_sizes)
            assert any(purpose == "maskable" for _, _, purpose in icon_sizes)
            REPORT["icons"] = [{"src": src, "size": list(size), "purpose": purpose} for src, size, purpose in icon_sizes]
            log(f"manifest valid with {len(icon_sizes)} icons")

            # Ask Chromium's installability check (best-effort; CDP support varies).
            try:
                cdp = context.new_cdp_session(page)
                cdp.send("Page.enable")
                manifest_check = cdp.send("Page.getAppManifest")
                REPORT["manifestErrors"] = manifest_check.get("errors", [])
                installability = cdp.send("Page.getInstallabilityErrors")
                REPORT["installabilityErrors"] = installability.get("installabilityErrors", [])
                log("CDP installability check completed")
            except Exception as exc:  # noqa: BLE001
                REPORT["installabilityCheck"] = f"unavailable: {exc!r}"

            origins = sorted({f"{urlparse(u).scheme}://{urlparse(u).netloc}" for u in REQUEST_URLS if not u.startswith("data:")})
            REPORT["origins"] = origins
            # Offline reload: service worker should serve the app shell.
            context.set_offline(True)
            page.reload(wait_until="domcontentloaded")
            page.wait_for_timeout(1200)
            expect(page.locator(".today-card")).to_be_visible()
            assert page.locator(".onboarding").count() == 0
            state = page.evaluate("() => JSON.parse(localStorage.getItem('fitness-record:v1'))")
            assert len(state["workouts"]) == 1
            assert "chest" in state["workouts"][0]["bodyParts"]
            log("offline reload works and the record is still present")
            guide_image = page.evaluate(
                """async () => {
                    const r = await fetch(new URL('exercise-guides/barbell-bench-press-1.webp', document.baseURI));
                    const b = await r.blob();
                    return { status: r.status, type: r.headers.get('content-type') || '', bytes: b.size };
                }"""
            )
            assert guide_image["status"] == 200, guide_image
            assert guide_image["type"].startswith("image/webp"), guide_image
            assert guide_image["bytes"] > 1000, guide_image
            log("offline exercise-guide image is served from the precache")
            page.screenshot(path=str(OUT / "20-pwa-offline-calendar.png"), full_page=False)

            page.locator(".bottom-nav").get_by_role("button", name="统计").click()
            # The month view still contains the record if the test crosses midnight into a new week.
            page.get_by_role("button", name="本月", exact=True).click()
            expect(page.locator(".stat-number").first).to_have_text("1")
            log("offline navigation to stats works")
            page.screenshot(path=str(OUT / "21-pwa-offline-stats.png"), full_page=False)

            if CONSOLE_ERRORS:
                REPORT["consoleErrors"] = CONSOLE_ERRORS
                raise AssertionError("console errors: " + " | ".join(CONSOLE_ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "98-pwa-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["consoleErrors"] = CONSOLE_ERRORS
            (OUT / "pwa-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("PWA CHECK FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("PWA CHECK PASSED", flush=True)
