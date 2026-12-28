"""V6 flow: open the illustrated exercise guide from the workout editor, verify images/steps/credit."""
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
                        "id": "guide-history",
                        "date": today_key,
                        "bodyParts": ["chest"],
                        "exercises": [
                            {
                                "exerciseId": "barbell-bench-press",
                                "sets": [{"weightKg": 40, "reps": 8}],
                            },
                            {
                                "exerciseId": "machine-chest-press",
                                "sets": [{"weightKg": 30, "reps": 10}],
                            },
                        ],
                        "createdAt": stamp,
                        "updatedAt": stamp,
                    }
                ],
                "activePlan": None,
            }
            page.evaluate("(seed) => localStorage.setItem('fitness-record:v1', JSON.stringify(seed))", seed)
            page.reload(wait_until="networkidle")
            page.locator(".day-workout .edit-link").first.click()
            expect(page.locator(".editor-screen")).to_be_visible()
            log("opened today's workout in the editor")

            guide_button = page.get_by_role("button", name="查看杠铃卧推的动作图解", exact=True)
            expect(guide_button).to_be_visible()
            guide_button.click()
            sheet = page.locator(".guide-sheet")
            expect(sheet).to_be_visible()
            expect(sheet).to_have_attribute("aria-label", "杠铃卧推 · 动作图解")
            assert sheet.locator(".guide-images img").count() == 2
            page.wait_for_function(
                "() => [...document.querySelectorAll('.guide-sheet .guide-images img')].every(i => i.complete && i.naturalWidth > 0)"
            )
            expect(sheet.locator(".guide-cue")).to_contain_text("肩胛贴稳凳面")
            expect(sheet).to_contain_text("动作步骤")
            expect(sheet).to_contain_text("呼吸节奏")
            expect(sheet).to_contain_text("尽量避开")
            expect(sheet).to_contain_text("下放时吸气")
            expect(sheet.locator(".guide-mistakes-list li")).to_have_count(1)
            assert sheet.locator(".guide-source a").count() == 4
            assert "creativecommons.org/licenses/by-sa/3.0" in sheet.locator(".guide-source a").nth(0).get_attribute("href")
            assert "wger.de/en/exercise/73/view/" in sheet.locator(".guide-source a").nth(1).get_attribute("href")
            first_image = sheet.locator(".guide-images img").first
            assert "exercise-guides/barbell-bench-press-1.webp" in first_image.get_attribute("src")
            shot(page, "90-v6-exercise-guide")
            log("guide modal shows two local images, cue, three steps, breathing, mistakes and CC credit")

            sheet.locator(".guide-source").scroll_into_view_if_needed()
            page.wait_for_timeout(200)
            expect(sheet.locator(".guide-source")).to_be_visible()
            shot(page, "91-v6-exercise-guide-source")
            sheet.get_by_role("button", name="关闭").click()
            expect(sheet).to_have_count(0)

            single_button = page.get_by_role("button", name="查看坐姿推胸的动作图解", exact=True)
            single_button.click()
            sheet = page.locator(".guide-sheet")
            expect(sheet).to_be_visible()
            assert sheet.locator(".guide-images.is-single img").count() == 1
            page.wait_for_function(
                "() => [...document.querySelectorAll('.guide-sheet .guide-images img')].every(i => i.complete && i.naturalWidth > 0)"
            )
            expect(sheet).to_contain_text("坐姿推胸")
            sheet.get_by_role("button", name="关闭").click()
            expect(sheet).to_have_count(0)
            log("single-image guide and close button work too")

            # Search by the colloquial name "肩外扩" finds the new shoulder external rotation exercise.
            page.locator(".add-exercise-btn").click()
            picker = page.locator(".exercise-picker-sheet")
            expect(picker).to_be_visible()
            picker.locator(".filter-chip").filter(has_text=re.compile("^全部$")).click()
            page.get_by_label("搜索动作").fill("肩外扩")
            expect(picker).to_contain_text("绳索肩外旋")
            page.get_by_role("button", name="添加绳索肩外旋").click()
            expect(picker).to_have_count(0)
            expect(page.locator(".exercise-card").last).to_contain_text("绳索肩外旋")
            page.get_by_role("button", name="查看绳索肩外旋的动作图解", exact=True).click()
            sheet = page.locator(".guide-sheet")
            expect(sheet).to_be_visible()
            expect(sheet).to_contain_text("肩外旋")
            expect(sheet).to_contain_text("屈肘约 90°")
            expect(sheet).to_contain_text("弹力带也能做")
            assert sheet.locator(".guide-images.is-single img").count() == 1
            page.wait_for_function(
                "() => [...document.querySelectorAll('.guide-sheet .guide-images img')].every(i => i.complete && i.naturalWidth > 0)"
            )
            shot(page, "92-v6-shoulder-external-rotation")
            sheet.get_by_role("button", name="关闭").click()
            expect(sheet).to_have_count(0)
            log("searching 肩外扩 finds 绳索肩外旋; its guide image and details load")
            page.get_by_role("button", name="返回").click()
            expect(page.locator(".editor-screen")).to_have_count(0)

            if ERRORS:
                raise AssertionError("console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "96-v6-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "v6-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("V6 E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("V6 E2E PASSED", flush=True)
