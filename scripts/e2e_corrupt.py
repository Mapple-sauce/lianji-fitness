"""Verify corrupted local data is not overwritten silently and can be recovered."""
import json
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
REPORT = {"steps": []}
ERRORS = []


def main():
    with sync_playwright() as p:
        chrome = sorted(Path.home().glob("AppData/Local/ms-playwright/chromium-*/chrome-win64/chrome.exe"))[-1]
        browser = p.chromium.launch(headless=True, executable_path=str(chrome))
        context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="zh-CN", accept_downloads=True)
        page = context.new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        page.on("console", lambda msg: ERRORS.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: ERRORS.append(str(err)))
        page.goto("http://127.0.0.1:5173", wait_until="networkidle")
        raw = '{"schemaVersion": 1, "onboardingDone": true, "profile": null, "workouts": [{"id": "broken"'
        page.evaluate("(raw) => localStorage.setItem('fitness-record:v1', raw)", raw)
        page.reload(wait_until="networkidle")
        expect(page.get_by_text("本地数据有点不对劲")).to_be_visible()
        assert page.locator(".onboarding").count() == 0
        assert page.evaluate("() => localStorage.getItem('fitness-record:v1')") == raw
        page.screenshot(path=str(OUT / "40-corrupt-data-screen.png"), full_page=False)

        with page.expect_download(timeout=10000) as dl:
            page.get_by_role("button", name="下载原始数据").click()
        exported = dl.value
        path = ROOT / "artifacts" / "corrupt-raw.txt"
        path.parent.mkdir(exist_ok=True)
        exported.save_as(str(path))
        assert path.read_text(encoding="utf-8") == raw
        REPORT["steps"].append("raw download preserves the original corrupt text")

        page.get_by_role("button", name="清空并重新开始").click()
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(500)
        expect(page.get_by_role("button", name="开始设置")).to_be_visible()
        new_value = page.evaluate("() => localStorage.getItem('fitness-record:v1')")
        assert new_value is not None and json.loads(new_value)["onboardingDone"] is False
        REPORT["steps"].append("clear leads back to onboarding with a fresh state")
        assert not ERRORS, ERRORS
        REPORT["ok"] = True
        browser.close()


if __name__ == "__main__":
    main()
    (OUT / "corrupt-report.json").write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding="utf-8")
    print("CORRUPT DATA CHECK PASSED", flush=True)
