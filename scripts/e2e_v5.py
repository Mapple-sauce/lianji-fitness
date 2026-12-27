"""V5 flow: configure default rest time in Me, verify the workout timer uses it, persists after reload."""
import json
import re
import sys
from datetime import date
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)
URL = "http://127.0.0.1:4173"
REPORT = {"steps": []}
ERRORS = []


def log(message):
    print(message, flush=True)
    REPORT["steps"].append(message)


def shot(page, name):
    page.wait_for_timeout(250)
    page.screenshot(path=str(OUT / f"{name}.png"), full_page=False)
    log(f"screenshot: {name}")


def read_state(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('fitness-record:v1'))")


def clock_seconds(text):
    minutes, seconds = text.strip().split(":")
    return int(minutes) * 60 + int(seconds)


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
        )
        page = context.new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        page.on("console", lambda msg: ERRORS.append(f"console: {msg.text}") if msg.type == "error" else None)
        page.on("pageerror", lambda err: ERRORS.append(f"pageerror: {err}"))

        try:
            page.goto(URL, wait_until="networkidle")
            today_key = page.evaluate("""() => {
                const d = new Date(); const p = n => String(n).padStart(2, '0');
                return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
            }""")
            stamp = "2026-12-25T10:00:00.000Z"
            seed = {
                "schemaVersion": 1,
                "onboardingDone": True,
                "profile": None,
                "workouts": [
                    {
                        "id": "rest-history",
                        "date": today_key,
                        "bodyParts": ["chest"],
                        "exercises": [
                            {
                                "exerciseId": "barbell-bench-press",
                                "sets": [{"weightKg": 40, "reps": 8}],
                            }
                        ],
                        "createdAt": stamp,
                        "updatedAt": stamp,
                    }
                ],
                "activePlan": None,
            }
            page.evaluate("(seed) => localStorage.setItem('fitness-record:v1', JSON.stringify(seed))", seed)
            page.reload(wait_until="networkidle")
            log("seeded one workout and an old state without restSeconds")

            # ---- Me -> rest setting ----
            page.locator(".bottom-nav").get_by_role("button", name="我的").click()
            card = page.locator(".rest-settings-card")
            expect(card).to_be_visible()
            expect(card.locator(".rest-setting-big")).to_contain_text("90")
            assert read_state(page).get("restSeconds") is None, "default should not be written until the user changes it"
            card.scroll_into_view_if_needed()
            shot(page, "80-v5-rest-setting-default")
            card.get_by_role("button", name="组间休息增加 15 秒").click()
            expect(card.locator(".rest-setting-big")).to_contain_text("105")
            assert read_state(page)["restSeconds"] == 105
            card.get_by_role("button", name="组间休息减少 15 秒").click()
            expect(card.locator(".rest-setting-big")).to_contain_text("90")
            assert read_state(page)["restSeconds"] == 90
            card.get_by_role("button", name="120 秒", exact=True).click()
            expect(card.locator(".rest-setting-big")).to_contain_text("120")
            assert card.get_by_role("button", name="120 秒", exact=True).get_attribute("aria-pressed") == "true"
            assert read_state(page)["restSeconds"] == 120
            card.scroll_into_view_if_needed()
            shot(page, "81-v5-rest-setting-120")
            log("rest setting can step +/-15, use presets, and saves immediately (now 120 seconds)")

            # ---- opening a workout should use 120 seconds ----
            page.locator(".bottom-nav").get_by_role("button", name="日历").click()
            page.locator(".day-workout .edit-link").first.click()
            expect(page.locator(".editor-screen")).to_be_visible()
            start = page.locator(".rest-presets").get_by_role("button", name="开始 120 秒")
            expect(start).to_be_visible()
            start.click()
            expect(page.locator(".rest-countdown")).to_be_visible()
            first_read = clock_seconds(page.locator(".rest-countdown").inner_text())
            assert 115 <= first_read <= 120, first_read
            shot(page, "82-v5-rest-timer-120")
            page.get_by_role("button", name="+30 秒").click()
            page.wait_for_timeout(350)
            after_add = clock_seconds(page.locator(".rest-countdown").inner_text())
            assert first_read + 25 <= after_add <= first_read + 30, (first_read, after_add)
            page.get_by_role("button", name="结束", exact=True).click()
            expect(page.locator(".rest-presets")).to_be_visible()
            expect(page.locator(".rest-presets").get_by_role("button", name="开始 120 秒")).to_be_visible()
            log("workout rest timer starts from 120 seconds; +30 and stop still work")
            page.get_by_role("button", name="返回").click()
            expect(page.locator(".editor-screen")).to_have_count(0)

            # ---- reload persists the configured setting ----
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(300)
            assert read_state(page)["restSeconds"] == 120
            page.locator(".bottom-nav").get_by_role("button", name="我的").click()
            expect(page.locator(".rest-settings-card .rest-setting-big")).to_contain_text("120")
            log("120-second setting persists after reload")

            if ERRORS:
                raise AssertionError("console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "96-v5-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "v5-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("V5 E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("V5 E2E PASSED", flush=True)
