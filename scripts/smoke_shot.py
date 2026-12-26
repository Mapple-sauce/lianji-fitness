from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent.parent / "screenshots"
OUT.mkdir(exist_ok=True)
URL = "http://127.0.0.1:5173/"

with sync_playwright() as p:
    chrome = sorted(Path.home().glob("AppData/Local/ms-playwright/chromium-*/chrome-win64/chrome.exe"))[-1]
    browser = p.chromium.launch(headless=True, executable_path=str(chrome))
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        locale="zh-CN",
    )
    page = context.new_page()
    errors = []
    page.on("console", lambda msg: errors.append(f"console {msg.type}: {msg.text}") if msg.type == "error" else None)
    page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(600)
    print("TITLE", page.title())
    print("H1", page.locator("h1").all_inner_texts())
    print("BODY-START", page.locator("body").inner_text()[:500].replace("\n", " | "))
    page.screenshot(path=str(OUT / "01-onboarding.png"), full_page=True)
    print("ERRORS", errors)
    browser.close()
