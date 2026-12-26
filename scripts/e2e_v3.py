"""V3 flows: new gym three-split plans, duplicate-and-edit, monthly agenda, rename exercise, record. """
import calendar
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
            js_weekday = (today.weekday() + 1) % 7
            stamp = "2026-12-25T10:00:00.000Z"
            seed = {
                "schemaVersion": 1,
                "onboardingDone": True,
                "profile": {"goal": "muscle", "experience": "new", "daysPerWeek": 3, "equipment": "gym"},
                "workouts": [],
                "activePlan": None,
            }
            page.evaluate("(seed) => localStorage.setItem('fitness-record:v1', JSON.stringify(seed))", seed)
            page.reload(wait_until="networkidle")
            log("seeded profile, no plans or workouts; today=" + today_key)

            # ---- built-in three-split plans ----
            page.locator(".bottom-nav").get_by_role("button", name="计划").click()
            plan_rows = page.locator(".plan-list .plan-list-row")
            assert plan_rows.count() == 6, plan_rows.count()
            expect(page.locator(".plan-list")).to_contain_text("三分化 · 推/拉/腿")
            expect(page.locator(".plan-list")).to_contain_text("三分化 · 胸背 / 肩臂 / 腿")
            page.locator(".plan-list-row", has_text="三分化 · 胸背 / 肩臂 / 腿").click()
            detail = page.locator(".plan-detail")
            expect(detail.locator(".plan-detail-title")).to_have_text("三分化 · 胸背 / 肩臂 / 腿")
            for day_name in ("胸背日", "肩臂日", "腿日"):
                expect(detail).to_contain_text(day_name)
            expect(detail).to_contain_text("蝴蝶机夹胸")
            expect(detail).to_contain_text("杠铃深蹲")
            log("both gym three-split plans are listed; the chest-back/shoulders-arms/legs template is complete")

            # ---- duplicate and edit the built-in plan ----
            page.get_by_role("button", name="复制并编辑这份计划").click()
            editor = page.locator(".custom-plan-editor")
            expect(editor).to_be_visible()
            assert "副本" in page.get_by_label("计划名称").input_value()
            page.get_by_label("计划名称").fill("我的三分化")
            page.get_by_label("训练日 1 名称").fill("胸背日·强化")
            editor.get_by_role("button", name="移除直臂下压").click()
            expect(editor).not_to_contain_text("直臂下压")
            day1 = editor.locator(".custom-day-card").nth(0)
            day1.get_by_role("button", name="添加动作").click()
            expect(page.locator(".exercise-picker-sheet")).to_be_visible()
            page.get_by_label("搜索动作").fill("引体向上")
            page.get_by_role("button", name="添加引体向上").click()
            expect(page.locator(".exercise-picker-sheet")).to_have_count(0)
            expect(day1).to_contain_text("引体向上")
            page.get_by_label("杠铃卧推 1-1 组数").fill("5")
            page.get_by_label("杠铃卧推 1-1 次数上限").fill("8")
            check_overflow(page, "custom-plan-editor-v3")
            shot(page, "60-v3-duplicate-plan-editor")
            page.get_by_role("button", name="保存自定义计划").click()
            expect(editor).to_have_count(0)
            expect(page.locator(".plan-detail-title")).to_have_text("我的三分化")
            expect(page.get_by_role("button", name="编辑计划")).to_be_visible()
            expect(page.get_by_role("button", name="删除计划")).to_be_visible()
            st = read_state(page)
            assert len(st["customPlans"]) == 1
            custom = st["customPlans"][0]
            assert custom["id"] != "three-split", "copy must not overwrite the built-in plan"
            assert custom["name"] == "我的三分化"
            assert custom["days"][0]["name"] == "胸背日·强化"
            assert custom["days"][0]["focusBodyParts"] == ["chest", "back"]
            day1_targets = {x["exerciseId"]: x for x in custom["days"][0]["exercises"]}
            assert day1_targets["barbell-bench-press"]["sets"] == 5
            assert day1_targets["barbell-bench-press"]["repMax"] == 8
            assert "straight-arm-pulldown" not in day1_targets
            assert "pull-up" in day1_targets
            log("duplicated built-in plan edits cleanly: renamed day, removed/added exercise, changed sets/reps")

            # ---- activate and include today in the schedule ----
            page.get_by_role("button", name="设为当前计划").click()
            sheet = page.locator(".sheet")
            expect(sheet).to_contain_text("安排训练日")
            labels = {0: "日", 1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六"}
            today_chip = labels[js_weekday]
            active_chips = page.locator(".sheet .weekday-chip.is-active").all_inner_texts()
            assert len(active_chips) == 3, active_chips
            if today_chip not in active_chips:
                other = next(label for label in active_chips if label != today_chip)
                page.locator(".sheet .weekday-chip").filter(has_text=re.compile(f"^{other}$")).click()
                page.locator(".sheet .weekday-chip").filter(has_text=re.compile(f"^{today_chip}$")).click()
            final_active = page.locator(".sheet .weekday-chip.is-active").all_inner_texts()
            assert len(final_active) == 3 and today_chip in final_active, final_active
            page.get_by_role("button", name="开始这个计划").click()
            expect(page.locator(".current-plan-card")).to_contain_text("我的三分化")
            st = read_state(page)
            active = st["activePlan"]
            assert active["planId"] == custom["id"]
            mapped_today_id = active["weekdayToPlanDay"].get(str(js_weekday))
            assert mapped_today_id, active
            mapped_day = next(d for d in custom["days"] if d["id"] == mapped_today_id)
            log(f"custom three-split active; today maps to {mapped_day['name']}")

            # ---- monthly agenda on the calendar ----
            page.locator(".bottom-nav").get_by_role("button", name="日历").click()
            expect(page.locator(".today-title")).to_have_text("今日计划")
            expect(page.locator(".today-detail")).to_contain_text("我的三分化")
            expect(page.locator(".today-detail")).to_contain_text(mapped_day["name"])
            page.locator(".agenda-toggle").click()
            expect(page.locator(".agenda-list")).to_be_visible()
            scheduled_dates = []
            last_day = calendar.monthrange(today.year, today.month)[1]
            for day_number in range(today.day, last_day + 1):
                d = date(today.year, today.month, day_number)
                if str((d.weekday() + 1) % 7) in active["weekdayToPlanDay"]:
                    scheduled_dates.append(d.isoformat())
            agenda_days = page.locator(".agenda-day")
            assert agenda_days.count() == len(scheduled_dates), (agenda_days.count(), scheduled_dates)
            first_agenda = agenda_days.first
            expect(first_agenda).to_contain_text(mapped_day["name"])
            expect(first_agenda).to_contain_text("我的三分化")
            first_exercise_id = mapped_day["exercises"][0]["exerciseId"]
            assert first_agenda.locator(".agenda-exercise-row").count() == len(mapped_day["exercises"])
            expect(first_agenda).to_contain_text("组 ×")
            expect(first_agenda.locator(".agenda-status")).to_have_text("计划")
            check_overflow(page, "month-agenda")
            shot(page, "61-v3-month-agenda")
            log(f"monthly agenda lists {agenda_days.count()} planned day(s) with plan, day, actions, sets and parts")

            # ---- open today's plan workout, rename an exercise, edit sets, save ----
            page.locator(".today-cta").click()
            expect(page.locator(".editor-screen")).to_be_visible()
            expect(page.locator(".plan-context")).to_contain_text("我的三分化 / " + mapped_day["name"])
            first_card = page.locator(".exercise-card").first
            library_name = first_card.locator(".exercise-name").inner_text().strip()
            first_card.get_by_role("button", name=f"编辑{library_name}的动作名字").click()
            name_input = page.get_by_label(f"编辑{library_name}的动作名字")
            name_input.fill("深蹲（主力）")
            name_input.press("Enter")
            expect(first_card.locator(".exercise-name")).to_have_text("深蹲（主力）")
            page.get_by_label(f"{library_name} 第 1 组重量").fill("60")
            page.get_by_label(f"{library_name} 第 1 组次数").fill("5")
            before_sets = first_card.locator(".set-row").count()
            first_card.get_by_role("button", name="添加一组").click()
            assert first_card.locator(".set-row").count() == before_sets + 1
            check_overflow(page, "workout-editor-renamed")
            shot(page, "62-v3-renamed-exercise-editor")
            page.get_by_role("button", name="保存训练").click()
            expect(page.locator(".editor-screen")).to_have_count(0)
            st = read_state(page)
            assert len(st["workouts"]) == 1
            workout = st["workouts"][0]
            assert workout["date"] == today_key
            entry = workout["exercises"][0]
            assert entry["displayName"] == "深蹲（主力）", entry
            assert len(entry["sets"]) == before_sets + 1, entry
            assert entry["sets"][0] == {"weightKg": 60, "reps": 5}
            log("workout saved with an edited exercise name, weight/reps and one added set")

            # today's workout card + monthly agenda should both use the new name
            expect(page.locator(".day-workout").first).to_contain_text("深蹲（主力）")
            recorded_agenda = page.locator(".agenda-day.is-recorded").first
            expect(recorded_agenda).to_contain_text("已记录")
            expect(recorded_agenda).to_contain_text("深蹲（主力）")
            expect(recorded_agenda.locator(".part-tag").first).to_be_visible()
            assert first_agenda.locator(".agenda-exercise-row").count() == len(mapped_day["exercises"])
            recorded_agenda.scroll_into_view_if_needed()
            shot(page, "63-v3-recorded-agenda")
            log("calendar day card and monthly agenda both show the renamed exercise and recorded sets")

            # ---- reload persists the edited name ----
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(300)
            expect(page.locator(".day-workout").first).to_contain_text("深蹲（主力）")
            st = read_state(page)
            assert st["workouts"][0]["exercises"][0]["displayName"] == "深蹲（主力）"
            log("renamed exercise persists after reload")

            if ERRORS:
                raise AssertionError("console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "96-v3-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "v3-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("V3 E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("V3 E2E PASSED", flush=True)
