"""V2 flows: PR/1RM progress modal, custom plan creation/activation/edit/delete, rest timer."""
import json
import re
import sys
from datetime import date, timedelta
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

            def ago(days):
                return (today - timedelta(days=days)).isoformat()

            seed = {
                "schemaVersion": 1,
                "onboardingDone": True,
                "profile": {"goal": "muscle", "experience": "new", "daysPerWeek": 3, "equipment": "gym"},
                "workouts": [
                    {
                        "id": "hist-1",
                        "date": ago(6),
                        "bodyParts": ["chest"],
                        "exercises": [{"exerciseId": "barbell-bench-press", "sets": [{"weightKg": 40, "reps": 10}]}],
                        "createdAt": stamp,
                        "updatedAt": stamp,
                    },
                    {
                        "id": "hist-2",
                        "date": ago(3),
                        "bodyParts": ["chest"],
                        "exercises": [{"exerciseId": "barbell-bench-press", "sets": [{"weightKg": 42.5, "reps": 8}]}],
                        "createdAt": stamp,
                        "updatedAt": stamp,
                    },
                    {
                        "id": "hist-3",
                        "date": ago(1),
                        "bodyParts": ["chest"],
                        "exercises": [{"exerciseId": "barbell-bench-press", "sets": [{"weightKg": 45, "reps": 6}]}],
                        "createdAt": stamp,
                        "updatedAt": stamp,
                    },
                ],
                "activePlan": None,
            }
            page.evaluate("(seed) => localStorage.setItem('fitness-record:v1', JSON.stringify(seed))", seed)
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(400)
            log("seeded 3 historical bench workouts; today=" + today_key)

            # ---- PR / 1RM progress ----
            page.locator(".bottom-nav").get_by_role("button", name="统计").click()
            expect(page.locator(".records-card")).to_contain_text("杠铃卧推")
            page.get_by_role("button", name="查看杠铃卧推的进展").click()
            sheet = page.locator(".progress-sheet")
            expect(sheet).to_be_visible()
            expect(sheet.locator(".progress-chart")).to_be_visible()
            assert sheet.locator(".progress-history-list li").count() == 3
            assert "54" in sheet.locator(".progress-stat-accent").inner_text()
            check_overflow(page, "progress-modal")
            shot(page, "50-v2-progress-modal")
            sheet.get_by_role("button", name="关闭").click()
            expect(sheet).to_have_count(0)
            log("progress modal shows 3 points and best e1RM 54kg")

            # ---- custom plan creation ----
            page.locator(".bottom-nav").get_by_role("button", name="计划").click()
            page.get_by_role("button", name=re.compile("新建自定义计划")).click()
            editor = page.locator(".custom-plan-editor")
            expect(editor).to_be_visible()
            page.get_by_label("计划名称").fill("我的推拉计划")
            page.get_by_label("计划简介").fill("测试用自定义计划")
            page.get_by_label("训练日 1 名称").fill("推日")
            page.get_by_label("训练日 2 名称").fill("拉日")
            check_overflow(page, "custom-plan-editor")

            day1 = editor.locator(".custom-day-card").nth(0)
            day1.get_by_role("button", name="添加动作").click()
            expect(page.locator(".exercise-picker-sheet")).to_be_visible()
            page.get_by_label("搜索动作").fill("卧推")
            page.get_by_role("button", name="添加杠铃卧推").click()
            expect(page.locator(".exercise-picker-sheet")).to_have_count(0)
            expect(day1).to_contain_text("杠铃卧推")
            page.get_by_label("杠铃卧推 1-1 组数").fill("4")
            page.get_by_label("杠铃卧推 1-1 次数上限").fill("10")
            # add a shoulder exercise on day 1 to test computed focus parts
            day1.get_by_role("button", name="添加动作").click()
            page.get_by_label("搜索动作").fill("肩推")
            page.get_by_role("button", name="添加哑铃肩推").click()
            expect(day1).to_contain_text("哑铃肩推")

            day2 = editor.locator(".custom-day-card").nth(1)
            day2.get_by_role("button", name="添加动作").click()
            page.get_by_label("搜索动作").fill("划船")
            page.get_by_role("button", name="添加杠铃划船").click()
            expect(day2).to_contain_text("杠铃划船")
            shot(page, "51-v2-custom-plan-editor")

            page.get_by_role("button", name="保存自定义计划").click()
            expect(editor).to_have_count(0)
            expect(page.locator(".plan-detail-title")).to_have_text("我的推拉计划")
            expect(page.get_by_role("button", name="编辑计划")).to_be_visible()
            expect(page.get_by_role("button", name="删除计划")).to_be_visible()
            expect(page.get_by_role("button", name="设为当前计划")).to_be_visible()
            st = read_state(page)
            assert len(st["customPlans"]) == 1
            custom = st["customPlans"][0]
            assert custom["name"] == "我的推拉计划"
            assert custom["days"][0]["focusBodyParts"] == ["chest", "shoulders"]
            assert custom["days"][0]["exercises"][0] == {"exerciseId": "barbell-bench-press", "sets": 4, "repMin": 8, "repMax": 10}
            assert custom["days"][1]["focusBodyParts"] == ["back"]
            log("custom plan saved with computed focus parts")
            shot(page, "52-v2-custom-plan-detail")

            # Activate the custom plan and pick today as one of its two days.
            page.get_by_role("button", name="设为当前计划").click()
            expect(page.locator(".sheet")).to_contain_text("安排训练日")
            labels = {0: "日", 1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六"}
            today_chip = labels[js_weekday]
            active_chips = page.locator(".sheet .weekday-chip.is-active").all_inner_texts()
            assert len(active_chips) == 2, active_chips
            if today_chip not in active_chips:
                other = active_chips[0]
                page.locator(".sheet .weekday-chip").filter(has_text=re.compile(f"^{other}$")).click()
                page.locator(".sheet .weekday-chip").filter(has_text=re.compile(f"^{today_chip}$")).click()
            page.get_by_role("button", name="开始这个计划").click()
            expect(page.locator(".current-plan-card")).to_contain_text("我的推拉计划")
            st = read_state(page)
            active = st["activePlan"]
            assert active["planId"] == custom["id"]
            assert len(active["weekdayToPlanDay"]) == 2
            mapped_today_id = active["weekdayToPlanDay"].get(str(js_weekday))
            assert mapped_today_id is not None, active
            mapped_day = next(d for d in custom["days"] if d["id"] == mapped_today_id)
            log(f"custom plan active; today maps to {mapped_day['name']}")

            # Calendar should now show today's custom-plan day.
            page.locator(".bottom-nav").get_by_role("button", name="日历").click()
            expect(page.locator(".today-title")).to_have_text("今日计划")
            expect(page.locator(".today-detail")).to_contain_text("我的推拉计划")
            expect(page.locator(".today-detail")).to_contain_text(mapped_day["name"])
            shot(page, "53-v2-custom-plan-calendar")
            page.get_by_role("button", name="开始今日训练").click()
            expect(page.locator(".editor-screen")).to_be_visible()
            expect(page.locator(".plan-context")).to_contain_text("来自计划 · 我的推拉计划 / " + mapped_day["name"])
            first_exercise_id = mapped_day["exercises"][0]["exerciseId"]
            first_exercise_name = {"barbell-bench-press": "杠铃卧推", "barbell-row": "杠铃划船"}[first_exercise_id]
            expect(page.locator(".exercise-card").first).to_contain_text(first_exercise_name)
            log("custom plan prefill works in WorkoutEditor")

            # ---- rest timer ----
            expect(page.locator(".rest-dock")).to_be_visible()
            page.locator(".rest-presets").get_by_role("button", name="开始 90 秒").click()
            expect(page.locator(".rest-countdown")).to_be_visible()
            assert page.locator(".rest-countdown").inner_text().strip() in ("1:30", "1:29", "1:28")
            shot(page, "54-v2-rest-timer")
            page.get_by_role("button", name="+30 秒").click()
            page.wait_for_timeout(300)
            assert page.locator(".rest-countdown").inner_text().strip() in ("2:00", "1:59", "1:58")
            page.get_by_role("button", name="结束", exact=True).click()
            expect(page.locator(".rest-presets")).to_be_visible()
            log("rest timer starts, counts down and stops")
            page.get_by_role("button", name="返回").click()
            expect(page.locator(".editor-screen")).to_have_count(0)

            # ---- edit the custom plan (while active) ----
            page.locator(".bottom-nav").get_by_role("button", name="计划").click()
            expect(page.locator(".current-plan-card")).to_contain_text("我的推拉计划")
            page.locator(".current-plan-card").get_by_role("button", name="查看计划").click()
            page.get_by_role("button", name="编辑计划").click()
            expect(page.locator(".custom-plan-editor")).to_be_visible()
            page.get_by_label("计划名称").fill("我的推拉计划 2.0")
            page.get_by_role("button", name="保存自定义计划").click()
            expect(page.locator(".plan-detail-title")).to_have_text("我的推拉计划 2.0")
            expect(page.get_by_text("当前计划", exact=True).first).to_be_visible()
            st = read_state(page)
            assert st["customPlans"][0]["name"] == "我的推拉计划 2.0"
            assert st["activePlan"]["planId"] == custom["id"]
            log("custom plan editing preserves the active plan when its days are unchanged")

            # ---- delete the custom plan ----
            page.get_by_role("button", name="删除计划").click()
            expect(page.locator(".plan-detail-title")).to_have_count(0)
            st = read_state(page)
            assert len(st["customPlans"]) == 0
            assert st["activePlan"] is None
            expect(page.locator(".plans-page")).to_be_visible()
            log("custom plan delete clears activePlan and returns to list")

            if ERRORS:
                raise AssertionError("console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "96-v2-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "v2-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("V2 E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("V2 E2E PASSED", flush=True)
