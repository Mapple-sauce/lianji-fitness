"""Secondary flows: skipped onboarding, profile-driven recommendation, plan dialog, picker, copy, delete, future date."""
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)
URL = "http://127.0.0.1:5173"
REPORT = {"steps": []}
ERRORS = []


def log(message):
    print(message, flush=True)
    REPORT["steps"].append(message)


def state(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('fitness-record:v1'))")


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
            page.get_by_role("button", name="暂时跳过，先看看").click()
            expect(page.locator(".today-card")).to_contain_text("还没有训练记录")
            expect(page.locator(".bottom-nav")).to_be_visible()
            log("skip onboarding goes to calendar")
            shot(page, "30-skipped-calendar-empty")

            # Plan page before a profile is available.
            page.locator(".bottom-nav").get_by_role("button", name="计划").click()
            expect(page.locator(".plan-prompt")).to_contain_text("先让我认识你")
            page.get_by_role("button", name=re.compile("去「我的」设置个人情况")).click()
            expect(page.get_by_text("我的训练档案")).to_be_visible()

            # Save a profile with gym + 4 days -> upper/lower recommendation.
            page.locator(".choice").filter(has_text=re.compile("^健身房")).click()
            page.locator(".choice").filter(has_text=re.compile("^4 天$")).click()
            page.get_by_role("button", name="保存个人情况").click()
            page.wait_for_timeout(500)
            profile = state(page)["profile"]
            assert profile["equipment"] == "gym" and profile["daysPerWeek"] == 4, profile
            assert state(page)["onboardingDone"] is True
            shot(page, "31-me-new-profile")

            page.locator(".bottom-nav").get_by_role("button", name="计划").click()
            rec_card = page.locator(".recommend-card")
            expect(rec_card).to_contain_text("上下肢分化")
            rec_card.get_by_role("button", name="设为当前计划").click()
            expect(page.locator(".sheet")).to_contain_text("安排训练日")
            shot(page, "32-weekday-dialog")

            # Confirm defaults: 4 recommended weekdays.
            page.locator(".sheet .weekday-chip.is-active").count()
            assert page.locator(".sheet .weekday-chip.is-active").count() == 4
            page.get_by_role("button", name="开始这个计划").click()
            expect(page.locator(".current-plan-card")).to_contain_text("上下肢分化")
            active = state(page)["activePlan"]
            assert active["planId"] == "upper-lower"
            assert len(active["weekdayToPlanDay"]) == 4
            log("plan activated from plan page with weekday dialog")
            shot(page, "33-current-plan")

            # Cancel plan from current plan card.
            page.get_by_role("button", name="取消当前计划").click()
            page.wait_for_timeout(400)
            assert state(page)["activePlan"] is None
            expect(page.locator(".current-plan-card")).to_have_count(0)
            expect(page.locator(".recommend-card")).to_contain_text("上下肢分化")
            log("plan cancellation works")

            # Manual workout with the exercise picker.
            page.locator(".bottom-nav").get_by_role("button", name="日历").click()
            expect(page.locator(".today-card")).to_contain_text("还没有训练记录")
            page.locator(".day-actions").get_by_role("button", name=re.compile("^记录这次训练")).click()
            expect(page.locator(".editor-screen")).to_be_visible()
            page.get_by_role("button", name="添加动作").click()
            expect(page.locator(".exercise-picker-sheet")).to_contain_text("选择动作")
            page.get_by_label("搜索动作").fill("卧推")
            page.wait_for_timeout(250)
            shot(page, "34-exercise-picker-search")
            page.get_by_role("button", name="添加杠铃卧推").click()
            expect(page.locator(".exercise-picker-sheet")).to_have_count(0)
            expect(page.locator(".exercise-card")).to_contain_text("杠铃卧推")
            assert page.locator(".part-chip.is-active").all_inner_texts() == ["胸"]
            page.locator('input[aria-label$="第 1 组重量"]').first.fill("30")
            shot(page, "35-editor-added-exercise")
            page.get_by_role("button", name="保存训练").click()
            page.wait_for_selector(".editor-screen", state="detached")
            expect(page.locator(".day-workout").first).to_contain_text("杠铃卧推")
            expect(page.locator(".day-workout").first).to_contain_text("30kg × 10")
            expect(page.locator(".day-workout").first).to_contain_text("自重 × 10")
            st = state(page)
            assert len(st["workouts"]) == 1
            assert st["workouts"][0]["bodyParts"] == ["chest"]
            assert st["workouts"][0]["exercises"][0]["sets"][0]["weightKg"] == 30
            log("exercise picker adds exercise, auto-adds body part, and saves")

            # New workout -> copy last.
            page.get_by_role("button", name=re.compile("再记一次训练")).click()
            expect(page.locator(".editor-screen")).to_be_visible()
            page.get_by_role("button", name="复制上次").click()
            expect(page.locator(".exercise-card")).to_contain_text("杠铃卧推")
            assert page.locator('input[aria-label$="第 1 组重量"]').first.input_value() == "30"
            page.get_by_role("button", name="保存训练").click()
            page.wait_for_selector(".editor-screen", state="detached")
            st = state(page)
            assert len(st["workouts"]) == 2
            assert all(w["date"] == st["workouts"][0]["date"] for w in st["workouts"])
            log("复制上次 duplicates exercise sets into a second record")

            # Edit -> delete one record.
            page.locator(".edit-link").first.click()
            expect(page.locator(".editor-screen")).to_be_visible()
            page.get_by_role("button", name="删除这次训练").click()
            page.wait_for_selector(".editor-screen", state="detached")
            assert len(state(page)["workouts"]) == 1
            log("edit/delete removes one record")

            # Future date: no record buttons in the selected-day panel.
            today_key = page.evaluate("""() => {
                const d = new Date(); const p = n => String(n).padStart(2, '0');
                return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
            }""")
            tomorrow = date.fromisoformat(today_key) + timedelta(days=1)
            future_label = f"{tomorrow.month} 月 {tomorrow.day} 日"
            page.get_by_role("button", name=re.compile(f"^{future_label}")).click()
            expect(page.locator(".selected-day")).to_contain_text("这一天还没到")
            assert page.locator(".selected-day .day-actions").count() == 0
            assert page.locator(".selected-day").get_by_role("button", name=re.compile("记录这次训练")).count() == 0
            log("future date is view-only")
            shot(page, "36-future-date-view")
            page.locator(".today-link").click()
            expect(page.locator(".selected-day-title")).to_contain_text(f"{date.fromisoformat(today_key).month} 月 {date.fromisoformat(today_key).day} 日")

            # Reload should go straight to calendar with profile and remaining record.
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(400)
            assert page.locator(".onboarding").count() == 0
            assert len(state(page)["workouts"]) == 1
            assert state(page)["profile"]["equipment"] == "gym"
            log("reload keeps skipped-onboarding state, profile and record")

            if ERRORS:
                raise AssertionError("console/page errors: " + " | ".join(ERRORS))
            REPORT["ok"] = True
        except Exception as exc:  # noqa: BLE001
            REPORT["ok"] = False
            REPORT["failure"] = repr(exc)
            try:
                page.screenshot(path=str(OUT / "97-secondary-failure.png"), full_page=False)
            except Exception:
                pass
            raise
        finally:
            REPORT["errors"] = ERRORS
            (OUT / "secondary-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("SECONDARY E2E FAILED:", repr(exc), flush=True)
        sys.exit(1)
    print("SECONDARY E2E PASSED", flush=True)
