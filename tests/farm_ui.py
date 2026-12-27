"""Offline Playwright test. Run npm run build and python3 tests/farm_ui.py."""

import json
import shutil
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"
URL = "https://xoxy123.github.io/clipper-dashboard/"
FARM = "https://shredbound-dashboard.gabriel-erikss137086.chatgpt.site/farm/?company=shredbound"
loads = []
errors = []


def serve(route):
    req = route.request
    if req.url.startswith(URL):
        asset = ROOT / (req.url.removeprefix(URL) or "index.html")
        if asset.parent == ROOT and asset.is_file():
            return route.fulfill(path=asset)
    if req.url.startswith(FARM):
        loads.append(req.url)
        assert "referer" not in req.headers
        return route.fulfill(content_type="text/html",body="<textarea></textarea>")
    if urlsplit(req.url).path == "/functions/v1/clippers":
        board = {"lastScan":"2026-12-18T13:30:00Z","total":1,
                 "viewsBoard":[{"views":93,"username":"private"}],
                 "improvedBoard":[{"gained":4,"username":"private"}],
                 "topViews":[],"topImproved":[]}
        return route.fulfill(json={"ok":True, "role":role, "me":{"username":"private"}, "board":board})
    if req.url.startswith("https://fonts.googleapis.com/"):
        return route.fulfill(content_type="text/css",body="")
    return route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),chromium_sandbox=True)
    for role in ["clipper","owner"]:
        page = browser.new_page(viewport={"width":390,"height":844})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("**/*",serve)
        page.add_init_script("if(self===top)localStorage.setItem('clippers.token','fixture')")
        page.goto(URL+"#farm")
        expect(page.locator("nav")).to_be_visible()
        frame = page.locator("#farm-frame")
        if role == "clipper":
            expect(page.locator("nav a[href='#farm']")).to_have_count(0)
            expect(frame).to_have_count(0)
            assert not loads
        else:
            expect(frame).to_be_visible()
            assert frame.bounding_box()["width"] <= 390
            url = frame.get_attribute("src")
            assert not any(value in url for value in ["private", "fixture"])
            metrics = json.loads(unquote(urlsplit(url).fragment.removeprefix("metrics=")))
            assert [row["value"] for row in metrics["social"]] == [93,4]
            chat = page.frame_locator("#farm-frame")
            chat.locator("textarea").fill("Unsent draft")
            page.evaluate("dispatchEvent(new HashChangeEvent('hashchange'))")
            expect(chat.locator("textarea")).to_have_value("Unsent draft")
            assert len(loads)==1
            page.locator("#logout").click()
            expect(frame).to_have_count(0)
        page.close()
    assert not errors,errors
    browser.close()
    print("Farm owner-only route, mobile layout, aggregate totals, retained chat and logout passed")
