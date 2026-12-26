"""V4 flows: month-first calendar, date -> part -> filtered exercise -> 30kg x 4 sets, desktop month layout."""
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


def check_overflow(page, label):
    dims = page.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
    assert dims["sw"] <= dims["iw"] + 1, (label, dims)
    REPORT.setdefault("overflow", {})[label] = dims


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
            today = date.fromisoformat(today_key)
            target_day = min(10, today.day)
            target_key = today.replace(day=target_day).isoformat()
            stamp = "2026-12-25T10:00:00.000Z"
            seed = {
                "schemaVersion": 1,
                "onboardingDone": True,
                "profile": None,
                "workouts": [],
                "activePlan": None,
            }
            page.evaluate("(seed) => localStorage.setItem('fitness-record:v1', JSON.stringify(seed))", seed)
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(300)
            log(f"seeded empty state; today={today_key}; target date={target_key}")

            # ---- month-first calendar on page load ----
            cal = page.locator(".calendar-card")
            today_card = page.locator(".today-card")
            expect(cal).to_be_visible()
            expect(cal.locator(".calendar-kicker")).to_contain_text("月历")
            assert page.locator(".calendar-grid .day-cell").count() == 42
            assert page.locator(".calendar-grid .day-cell:not(.is-outside)").count() >= 28
            cal_box = cal.bounding_box()
            today_box = today_card.bounding_box()
            assert cal_box and today_box and cal_box["y"] < today_box["y"], (cal_box, today_box)
            assert cal_box["y"] + cal_box["height"] < 844, cal_box
            check_overflow(page, "month-first-mobile")
            shot(page, "70-v4-month-first-mobile")
            log("month calendar is now the first main card and the whole grid fits in the first 390x844 screen")

            # ---- click a date -> choose body part -> exercise picker prefiltered ----
            target_cell = page.locator(f'.calendar-grid .day-cell[aria-label^="{today.month} 月 {target_day} 日"]').first
            target_cell.click()
            expect(page.locator(".selected-day-title")).to_contain_text(f"{today.month} 月 {target_day} 日")
            page.get_by_role("button", name=re.compile("记录这次训练")).click()
            expect(page.locator(".editor-screen")).to_be_visible()
            parts = [x.strip() for x in page.locator(".part-chip").all_inner_texts()]
            for expected_part in ("胸", "肩", "腿", "腹"):
                assert expected_part in parts, parts
            page.locator(".part-chip").filter(has_text=re.compile("^胸$")).click()
            expect(page.locator(".part-filter-hint")).to_contain_text("已选「胸」")
            page.get_by_role("button", name="添加动作").click()
            picker = page.locator(".exercise-picker-sheet")
            expect(picker).to_be_visible()
            active_filter = page.locator(".exercise-picker-sheet .filter-chip.is-active")
            expect(active_filter).to_have_text("胸")
            expect(picker).to_contain_text("坐姿推胸")
            expect(picker).to_contain_text("杠铃卧推")
            expect(picker).not_to_contain_text("杠铃深蹲")
            page.get_by_label("搜索动作").fill("推胸")
            expect(picker).to_contain_text("坐姿推胸")
            shot(page, "71-v4-chest-exercise-filter")
            page.get_by_role("button", name="添加坐姿推胸").click()
            expect(picker).to_have_count(0)
            expect(page.locator(".exercise-card")).to_contain_text("坐姿推胸")
            log("chest filter automatically limits the picker to chest exercises; 坐姿推胸 is available")

            # ---- 30 kg x 4 sets ----
            assert page.locator(".exercise-card .set-row").count() == 3
            page.get_by_role("button", name="添加一组").click()
            assert page.locator(".exercise-card .set-row").count() == 4
            for index in range(1, 5):
                page.get_by_label(f"坐姿推胸 第 {index} 组重量").fill("30")
                page.get_by_label(f"坐姿推胸 第 {index} 组次数").fill("10")
            page.get_by_role("button", name="保存训练").click()
            expect(page.locator(".editor-screen")).to_have_count(0)
            st = read_state(page)
            assert len(st["workouts"]) == 1
            workout = st["workouts"][0]
            assert workout["date"] == target_key, workout
            assert workout["bodyParts"] == ["chest"], workout
            assert len(workout["exercises"]) == 1
            entry = workout["exercises"][0]
            assert entry["exerciseId"] == "machine-chest-press"
            assert entry["sets"] == [{"weightKg": 30, "reps": 10}] * 4, entry
            log("saved 坐姿推胸 at 30kg x 10 reps x 4 sets under body part chest")

            selected_workout = page.locator(".day-workout").first
            expect(selected_workout).to_contain_text("胸")
            expect(selected_workout).to_contain_text("坐姿推胸")
            expect(selected_workout).to_contain_text("30kg × 10")
            page.locator(".agenda-toggle").click()
            agenda_day = page.locator(".agenda-day.is-recorded").first
            expect(agenda_day).to_contain_text("坐姿推胸")
            expect(agenda_day).to_contain_text("30kg × 10")
            log("selected-day detail and monthly agenda both show the new chest workout")

            # ---- desktop layout: full month left, selected day right ----
            page.set_viewport_size({"width": 1440, "height": 1000})
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(400)
            assert page.evaluate("() => window.innerWidth") == 1440
            assert page.locator(".calendar-grid .day-cell").count() == 42
            day_cell = page.locator(f'.calendar-grid .day-cell[aria-label^="{today.month} 月 {target_day} 日"]').first
            day_cell.click()
            cal = page.locator(".calendar-card")
            selected = page.locator(".selected-day")
            cal_box = cal.bounding_box()
            selected_box = selected.bounding_box()
            assert cal_box and selected_box
            assert cal_box["width"] > 450, cal_box
            assert selected_box["x"] > cal_box["x"] + cal_box["width"], (cal_box, selected_box)
            assert abs(selected_box["y"] - cal_box["y"]) < 40, (cal_box, selected_box)
            shell_width = page.locator(".app-shell").bounding_box()["width"]
            assert shell_width >= 1000, shell_width
            check_overflow(page, "month-first-desktop")
            shot(page, "72-v4-desktop-month-workspace")
            log("desktop shows a wide month workspace: month calendar left, selected-day details right")

            if ERRORS:
                raise AssertionError("console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "96-v4-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "v4-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("V4 E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("V4 E2E PASSED", flush=True)
