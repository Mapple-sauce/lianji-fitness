"""Mobile-viewport end-to-end check for the 练记 PWA (dev server at :5173)."""
import json
import re
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
ARTIFACTS = ROOT / "artifacts"
OUT.mkdir(exist_ok=True)
ARTIFACTS.mkdir(exist_ok=True)
URL = "http://127.0.0.1:5173"

REPORT = {"steps": [], "errors": [], "console": [], "data": {}}
ERRORS = []


def log(message):
    print(message, flush=True)
    REPORT["steps"].append(message)


def shot(page, name):
    page.wait_for_timeout(250)
    page.screenshot(path=str(OUT / f"{name}.png"), full_page=True)
    log(f"screenshot: {name}")


def check_overflow(page, label):
    dims = page.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
    assert dims["sw"] <= dims["iw"] + 1, f"horizontal overflow on {label}: {dims}"
    REPORT["data"].setdefault("overflow", {})[label] = dims


def read_state(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('fitness-record:v1'))")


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
            accept_downloads=True,
        )
        page = context.new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        page.on("console", lambda msg: ERRORS.append(f"console {msg.type}: {msg.text}") if msg.type == "error" else (REPORT["console"].append(f"{msg.type}: {msg.text}") if msg.type == "warning" else None))
        page.on("pageerror", lambda err: ERRORS.append(f"pageerror: {err}"))

        try:
            page.goto(URL, wait_until="networkidle")
            page.wait_for_timeout(500)
            assert "练记" in page.title()
            expect(page.get_by_role("button", name="开始设置")).to_be_visible()
            check_overflow(page, "onboarding-welcome")
            shot(page, "01-onboarding-welcome")

            today_key = page.evaluate("""() => {
                const d = new Date(); const p = n => String(n).padStart(2, '0');
                return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
            }""")
            today = date.fromisoformat(today_key)
            yesterday = today - timedelta(days=1)
            js_weekday = (today.weekday() + 1) % 7
            log(f"browser today={today_key} js_weekday={js_weekday}")
            REPORT["data"]["today"] = today_key

            page.get_by_role("button", name="开始设置").click()
            expect(page.get_by_text("先了解你，")).to_be_visible()
            check_overflow(page, "onboarding-questions")
            shot(page, "02-onboarding-questions")

            page.get_by_role("button", name=re.compile("^增肌")).click()
            page.get_by_role("button", name=re.compile("^健身房")).click()
            page.get_by_role("button", name="看我的计划建议").click()

            expect(page.get_by_text("新手全身入门", exact=True).first).to_be_visible()
            check_overflow(page, "onboarding-recommend")
            shot(page, "03-onboarding-recommend")

            page.get_by_role("button", name="使用这个计划").click()
            expect(page.get_by_text("放进你的一周。")).to_be_visible()
            check_overflow(page, "onboarding-days")

            # Default recommended weekdays are [1, 3, 5] (Mon/Wed/Fri).
            chosen = [1, 3, 5]
            chip_labels = {0: "日", 1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六"}
            if js_weekday not in chosen:
                remove = chosen[0]
                page.locator(".weekday-chip").filter(has_text=re.compile(f"^{chip_labels[remove]}$")).click()
                chosen.remove(remove)
                page.locator(".weekday-chip").filter(has_text=re.compile(f"^{chip_labels[js_weekday]}$")).click()
                chosen.append(js_weekday)
            ordered = sorted(chosen, key=lambda d: [1, 2, 3, 4, 5, 6, 0].index(d))
            expected_index = ordered.index(js_weekday)
            expected_day_name = ["全身 A", "全身 B", "全身 C"][expected_index]
            log(f"chosen weekdays={chosen}, expected today plan day={expected_day_name}")
            shot(page, "04-onboarding-days")

            start_button = page.get_by_role("button", name="开始练")
            expect(start_button).to_be_enabled()
            start_button.click()

            expect(page.get_by_text("今日计划", exact=True)).to_be_visible()
            expect(page.locator(".today-detail")).to_contain_text(expected_day_name)
            check_overflow(page, "calendar-with-plan")
            shot(page, "05-calendar-today-plan")

            page.get_by_role("button", name="开始今日训练").click()
            expect(page.locator(".editor-screen")).to_be_visible()
            expect(page.get_by_text("来自计划 · 新手全身入门 / " + expected_day_name)).to_be_visible()
            check_overflow(page, "workout-editor")
            shot(page, "06-workout-editor")

            weight_input = page.locator('input[aria-label$="第 1 组重量"]').first
            assert weight_input.count() == 1
            weight_input.fill("40")
            shot(page, "07-workout-editor-filled")
            page.get_by_role("button", name="保存训练").click()
            page.wait_for_selector(".editor-screen", state="detached")

            expect(page.get_by_text("今日已完成")).to_be_visible()
            check_overflow(page, "calendar-after-save")
            shot(page, "08-calendar-today-saved")

            state = read_state(page)
            assert state is not None
            assert len(state["workouts"]) == 1
            workout = state["workouts"][0]
            assert len(workout["exercises"]) >= 4
            assert sum(len(e["sets"]) for e in workout["exercises"]) > 0
            log(f"after first save: {len(workout['exercises'])} exercises, {sum(len(e['sets']) for e in workout['exercises'])} sets")

            # Select yesterday and add a body-part-only record.
            y_label = f"{yesterday.month} 月 {yesterday.day} 日"
            page.get_by_role("button", name=re.compile(f"^{y_label}")).click()
            expect(page.locator(".selected-day-title")).to_contain_text(y_label)
            page.get_by_role("button", name=re.compile("^记录这次训练")).click()
            expect(page.locator(".editor-screen")).to_be_visible()
            page.locator(".part-chip").filter(has_text=re.compile("^胸$")).click()
            shot(page, "09-editor-bodypart-only")
            page.get_by_role("button", name="保存训练").click()
            page.wait_for_selector(".editor-screen", state="detached")
            expect(page.locator(".selected-day-title")).to_contain_text(y_label)
            expect(page.locator(".day-workout").last).to_contain_text("只记录了部位")
            check_overflow(page, "calendar-bodypart-only")
            shot(page, "10-calendar-past-bodypart")

            # Statistics page.
            page.locator(".bottom-nav").get_by_role("button", name="统计").click()
            expect(page.locator(".stats-page")).to_be_visible()
            check_overflow(page, "stats")
            stat_numbers = page.locator(".stat-number").all_inner_texts()
            log(f"stat numbers: {stat_numbers}")
            state2 = read_state(page)
            week_start = today - timedelta(days=today.weekday())
            week_end = week_start + timedelta(days=6)
            in_week = [w for w in state2["workouts"] if week_start.isoformat() <= w["date"] <= week_end.isoformat()]
            expected_sets = sum(len(e["sets"]) for w in in_week for e in w["exercises"])
            expected_volume = sum((s["weightKg"] or 0) * s["reps"] for w in in_week for e in w["exercises"] for s in e["sets"])
            assert stat_numbers[0].strip() == str(len(in_week)), stat_numbers
            assert stat_numbers[1].strip() == str(len(set(w["date"] for w in in_week))), stat_numbers
            assert stat_numbers[2].strip() == str(expected_sets), stat_numbers
            assert stat_numbers[3].replace("kg", "").replace(",", "").strip() == str(expected_volume), stat_numbers
            bars = page.locator(".stat-bar-row").all_inner_texts()
            log(f"body-part bars: {bars}")
            assert page.locator(".stat-bar-row").count() > 0
            shot(page, "11-stats-week")

            # Month toggle should keep the same twice records for this month.
            page.get_by_role("button", name="本月").click()
            page.wait_for_timeout(200)
            shot(page, "12-stats-month")
            assert page.locator(".stat-number").first.inner_text().strip() == str(len(state2["workouts"]))

            # Plans page and progress.
            page.locator(".bottom-nav").get_by_role("button", name="计划").click()
            expect(page.locator(".plans-page")).to_be_visible()
            check_overflow(page, "plans")
            expect(page.locator(".current-plan-card")).to_contain_text("新手全身入门")
            progress_text = page.locator(".plan-progress-number").inner_text()
            log(f"plan progress: {progress_text}")
            assert "1" in progress_text and "3" in progress_text
            shot(page, "13-plans")

            page.get_by_role("button", name="查看计划").first.click()
            expect(page.locator(".plan-detail-title")).to_have_text("新手全身入门")
            check_overflow(page, "plan-detail")
            shot(page, "14-plan-detail")
            page.locator(".back-link").click()
            expect(page.locator(".current-plan-card")).to_be_visible()

            # Me, export, invalid/valid import.
            page.locator(".bottom-nav").get_by_role("button", name="我的").click()
            expect(page.get_by_text("我的训练档案")).to_be_visible()
            check_overflow(page, "me")
            shot(page, "15-me")

            with page.expect_download(timeout=15000) as download_info:
                page.get_by_role("button", name=re.compile("导出备份")).click()
            download = download_info.value
            export_path = ARTIFACTS / "backup-test.json"
            download.save_as(str(export_path))
            exported = json.loads(export_path.read_text(encoding="utf-8"))
            assert exported["schemaVersion"] == 1
            assert len(exported["workouts"]) == 2
            assert exported["profile"]["equipment"] == "gym"
            log(f"exported backup: {download.suggested_filename} (workouts={len(exported['workouts'])})")
            REPORT["data"]["download"] = download.suggested_filename

            invalid_path = ARTIFACTS / "invalid-import.json"
            invalid_path.write_text("{ not a valid backup", encoding="utf-8")
            page.locator('input[type="file"]').set_input_files(str(invalid_path))
            page.wait_for_selector(".toast-error", timeout=5000)
            error_toast = page.locator(".toast-error").inner_text()
            log(f"invalid import toast: {error_toast}")
            assert "导入失败" in error_toast
            shot(page, "16-me-invalid-import")

            # Valid import restores the same state.
            page.locator('input[type="file"]').set_input_files(str(export_path))
            page.wait_for_selector(".toast-success", timeout=5000)
            page.wait_for_timeout(500)
            assert len(read_state(page)["workouts"]) == 2

            # Reload: onboarding should not reappear and data must persist.
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(500)
            assert page.locator(".onboarding").count() == 0
            expect(page.locator(".today-card")).to_contain_text("今日已完成")
            expect(page.locator(".day-workout").first).to_be_visible()
            assert len(read_state(page)["workouts"]) == 2
            check_overflow(page, "calendar-after-reload")
            shot(page, "17-calendar-after-reload")

            # Clear all data -> onboarding should reappear.
            page.locator(".bottom-nav").get_by_role("button", name="我的").click()
            page.get_by_role("button", name=re.compile("清空所有数据")).click()
            page.wait_for_timeout(500)
            expect(page.get_by_role("button", name="开始设置")).to_be_visible()
            log("clear-all returned to onboarding")
            shot(page, "18-onboarding-after-clear")

            if ERRORS:
                raise AssertionError("Console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "99-failure.png"), full_page=True)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "e2e-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("E2E PASSED", flush=True)
