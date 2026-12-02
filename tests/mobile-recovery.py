"""Run with Python Playwright against a local production build on port 3994."""
import os
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ORIGIN = "http://127.0.0.1:3994"
KEY = "fictional-browser-test-key"
MODEL = "gemini-3.8-flash"


def verify(browser, device):
    context = browser.new_context(
        **device,
        permissions=["clipboard-read", "clipboard-write"],
        service_workers="block",
    )
    page = context.new_page()
    scenario = "valid"
    site_leaks = []
    calls = []
    held = []
    blocked_external_hosts = []

    def block_unexpected_external(route):
        if route.request.url.startswith(ORIGIN + "/"):
            route.continue_()
        else:
            blocked_external_hosts.append(urlsplit(route.request.url).netloc)
            route.abort()

    def intercept(route):
        calls.append(route.request.method)
        if scenario == "invalid":
            route.fulfill(status=403, body="{}")
        elif route.request.method == "GET":
            route.fulfill(json={"models": [{"name": "models/" + MODEL,
                                            "supportedGenerationMethods": ["generateContent"]}]})
        elif scenario == "empty":
            route.fulfill(json={"candidates": []})
        elif scenario == "offline":
            route.abort()
        elif scenario == "pending":
            held.append(route)
        else:
            route.fulfill(json={"candidates": [{"content": {"parts": [{"text": "Synthetic reply."}]}}]})

    def inspect(request):
        if request.url.startswith(ORIGIN) and KEY in str((request.url, request.headers, request.post_data)):
            site_leaks.append(request.method)

    context.route("**/*", block_unexpected_external)
    context.route("https://generativelanguage.googleapis.com/**", intercept)
    page.on("request", inspect)
    page.goto(ORIGIN)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    settings = button("Open simulator settings")
    settings.click()
    field = page.get_by_label("Personal Gemini API key")
    assert field.get_attribute("type") == "password"
    page.evaluate("(key) => navigator.clipboard.writeText(key)", KEY)
    field.focus()
    page.keyboard.press("Control+v")
    assert field.input_value() == KEY
    field.fill("")
    button("Paste from Clipboard").click()
    page.get_by_text("Key pasted.", exact=False).wait_for()
    assert field.input_value() == KEY and field.get_attribute("type") == "password"
    context.grant_permissions(["clipboard-write"], origin=ORIGIN)
    # Explicitly deny reads through Chromium permissions; ordinary input stays available.
    devtools = context.new_cdp_session(page)
    devtools.send("Browser.setPermission", {"permission": {"name": "clipboard-read"},
                  "setting": "denied", "origin": ORIGIN,
                  "browserContextId": devtools.send("Target.getTargetInfo")["targetInfo"]["browserContextId"]})
    field.fill("")
    button("Paste from Clipboard").click()
    page.get_by_text("Clipboard access is unavailable.", exact=False).wait_for()
    assert field.evaluate("(el) => document.activeElement === el")
    field.press_sequentially(KEY)
    assert field.input_value() == KEY and not calls
    button("Show key").click()
    assert field.get_attribute("type") == "text"
    button("Hide key").click()
    scenario = "invalid"
    button("Connect and test Gemini").click()
    page.get_by_text("Google denied", exact=False).wait_for()
    button("Close simulator settings").click()
    site_posts = []
    page.on("request", lambda r: site_posts.append(r.method) if r.url.endswith("/api/chat") and r.method == "POST" else None)
    button("Send standard greeting").click()
    button("Retry last message").wait_for()
    assert not site_posts and calls == ["POST"]
    button("Reset case simulation").click()
    settings.click()
    field.fill(KEY)
    scenario = "valid"
    button("Connect and test Gemini").click()
    page.get_by_text("Connected · " + MODEL).wait_for()
    page.get_by_text("Generated test reply: Synthetic reply.").wait_for()
    assert calls == ["POST", "POST"]
    button("Apply Settings").click()

    scenario = "empty"
    button("Send standard greeting").click()
    retry = button("Retry last message")
    retry.wait_for()
    scenario = "offline"
    retry.click()
    page.get_by_text("Google could not be reached.", exact=False).wait_for()
    scenario = "pending"
    retry.click()
    button("Cancel pending response").click()
    page.get_by_text("Response canceled.", exact=False).wait_for()
    scenario = "valid"
    retry.click()
    page.get_by_text("Synthetic reply.", exact=True).wait_for()
    assert page.get_by_text("I'm your doctor today.", exact=False).count() == 1

    scenario = "pending"
    page.locator("#consultation-message").fill("Second question")
    button("Send message").click()
    button("Cancel pending response").wait_for()
    count = len(calls)
    page.locator("form").evaluate("(form) => {form.requestSubmit(); form.requestSubmit()}")
    assert len(calls) == count
    settings.click()
    page.locator("#settings-patient").select_option(index=1)
    button("Apply Settings").click()
    button("Send standard greeting").wait_for()
    assert page.get_by_text("Second question", exact=True).count() == 0
    settings.click()
    button("Disconnect and remove key").click()
    assert field.input_value() == ""
    assert KEY not in page.evaluate("JSON.stringify([localStorage, sessionStorage])")
    assert not site_leaks
    assert not blocked_external_hosts, (
        "Unexpected external requests were blocked: " + ", ".join(blocked_external_hosts)
    )
    page.set_viewport_size({"width": 1440, "height": 900})
    assert field.is_visible()
    for route in held:
        route.abort()
    context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv("CHROMIUM_PATH"),
            args=["--host-resolver-rules=MAP * ~NOTFOUND,EXCLUDE 127.0.0.1"],
        )
        verify(browser, playwright.devices["Pixel 7"])
        browser.close()
