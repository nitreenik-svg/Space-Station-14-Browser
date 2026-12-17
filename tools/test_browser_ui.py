"""Check the existing web interface with real pointer input and retain screenshots."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright, expect


def exercise(browser, base, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height))
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    output = Path("artifacts/ui") / str(width)
    output.mkdir(parents=True, exist_ok=True)

    def capture(name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=output / f"{name}.png", animations="disabled")

    try:
        page.goto(base)
        logo = page.locator('[data-name="Logo"]')
        expect(logo).to_be_visible()
        background = page.locator(".parallax")
        expect(background).to_have_css("background-size", "1536px 1536px")
        expect(background).to_have_css("animation-duration", "307.2s, 76.8s")
        capture("menu")
        box = logo.bounding_box()
        print(width, "logo", box, flush=True)
        assert box["width"] == 300 and box["height"] == 149
        assert abs(box["y"] - 30) < 1
        options = page.locator('[data-name="OptionsButton"]')
        options.click()
        dialog = page.get_by_role("dialog", name="Game Options")
        expect(dialog).to_be_visible()
        tabs = dialog.get_by_role("tab")
        expect(tabs).to_have_count(6)
        for i in range(6):
            tabs.nth(i).click()
            expect(tabs.nth(i)).to_have_attribute("aria-selected", "true")
            if i == 4:
                motion = dialog.locator('[data-name="ReducedMotionCheckBox"] input')
                motion.check()
                expect(background).to_have_css("animation-name", "none")
                motion.uncheck()
                expect(background).to_have_css("animation-name", "scroll-x, scroll-y")
            capture(f"options-{i}")
        assert page.evaluate("document.fonts.check('13px BoxfontSS14')")
        close = dialog.locator('[data-name="CloseButton"]')
        rect = close.bounding_box()
        assert rect["x"] >= 0 and rect["x"] + rect["width"] <= width, rect
        close.click()
        expect(dialog).to_have_count(0)
        options.click()
        page.keyboard.press("Escape")
        expect(dialog).to_have_count(0)
        page.goto(base + "ui-port.html?screen=hud")
        toggle = page.locator('[data-slot="inventory"]')
        inventory = page.locator(".inventory-hotbar")
        expect(inventory).to_be_hidden()
        page.locator('[data-name="GuidebookButton"]').click()
        guide = page.get_by_role("dialog", name="Guidebook")
        guide.locator('[data-guide="NewPlayer"]').click()
        expect(guide.get_by_role("heading", name="Welcome to Space Station 14!")).to_be_visible()
        guide.get_by_role("button", name="controls", exact=True).click()
        expect(guide.locator('[data-name="BackButton"]')).to_be_enabled()
        guide.locator('[data-name="BackButton"]').click()
        expect(guide.get_by_role("heading", name="Welcome to Space Station 14!")).to_be_visible()
        capture("guidebook")
        guide.locator('[data-name="ForwardButton"]').click()
        page.keyboard.press("Escape")
        expect(guide).to_have_count(0)
        page.keyboard.press("Numpad0")
        expect(guide).to_be_visible()
        page.keyboard.press("Shift+Escape")
        expect(guide).to_have_count(0)
        page.keyboard.press("i")
        expect(inventory).to_be_visible()
        page.keyboard.press("i")
        expect(inventory).to_be_hidden()
        hands = page.locator('[data-name="HandContainer"] button')
        hands.first.click()
        page.keyboard.press("x")
        expect(hands.last).to_have_attribute("aria-pressed","true")
        page.keyboard.press("Shift+x")
        expect(hands.first).to_have_attribute("aria-pressed","true")
        toggle.click()
        expect(inventory).to_be_visible()
        capture("inventory")
        toggle.click()
        expect(inventory).to_be_hidden()
        page.keyboard.press("Escape")
        expect(page.get_by_role("dialog")).to_be_visible()
        capture("escape")
        assert not errors, errors
    except Exception:
        print(errors, flush=True)
        capture("failure")
        raise
    finally:
        page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                for size in [(1920, 1080), (1366, 768), (800, 600)]:
                    exercise(browser, f"http://127.0.0.1:{server.server_port}/", *size)
                browser.close()
        finally:
            server.shutdown()
