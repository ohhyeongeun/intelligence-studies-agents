"""Optional smoke test. Start python -m http.server 8766 in this directory."""
import csv
import io
import os
from playwright.sync_api import sync_playwright

BASE = os.getenv("PUBLICATION_TEST_URL", "http://127.0.0.1:8766/")
launch = {"executable_path": os.getenv("CHROMIUM_EXECUTABLE"),
          "args": ["--no-sandbox", "--disable-gpu", "--no-zygote"]}
if BASE.startswith("https://") and os.getenv("HTTPS_PROXY"):
    launch["proxy"] = {"server": os.environ["HTTPS_PROXY"]}

with sync_playwright() as p:
    browser = p.chromium.launch(**launch)
    for w, h in [(1440, 1000), (390, 844), (320, 740)]:
        ctx = browser.new_context(viewport={"width": w, "height": h},
                                  accept_downloads=True, ignore_https_errors=BASE.startswith("https://"))
        page = ctx.new_page()
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))
        page.goto(BASE)
        page.locator("#workspace").wait_for(state="visible")
        assert page.locator("#total").inner_text() == "37"
        assert page.locator("#sourceCount").inner_text() == "15"
        assert page.locator(".record").count() == 37
        page.locator("#query").fill("2026 국가정보보호")
        assert page.locator(".record").count() == 2
        assert page.get_by_text("한국인터넷진흥원 원문 ↗").count() == 1
        page.locator("#org").select_option("국가정보원")
        page.locator("#kind").select_option("백서")
        page.locator("#year").select_option("2026")
        assert page.locator(".record").count() == 2
        with page.expect_download() as d:
            page.locator("#csv").click()
        raw = d.value.path().read_bytes()
        rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
        assert raw.startswith(b"\xef\xbb\xbf") and len(rows) == 2
        assert all(r["date_kind"] == "등록일" and "nis.go.kr" in r["original_url"] for r in rows)
        with page.expect_download() as d:
            page.locator("#bib").click()
        assert "원문 확인 필요" in d.value.path().read_text()
        page.locator(".record").first.get_by_role("button", name="＋ 읽기목록").click()
        assert page.locator("#savedCount").inner_text() == "1"
        page.reload()
        page.locator("#workspace").wait_for(state="visible")
        page.locator("#savedOnly").check()
        assert page.locator(".record").count() == 1
        page.locator("#reset").click()
        page.locator("#query").fill("일치없는검색어_123")
        assert page.locator("#csv").is_disabled()
        assert page.locator("#bib").is_disabled()
        page.locator("#reset").click()
        assert page.locator(".record").count() == 37
        page.locator("#theme").click()
        assert page.locator("html").get_attribute("data-theme") in ["dark", "light"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        assert all(r.startswith(BASE) for r in requests), requests
        print(w, "PASS", "requests", len(requests))
        ctx.close()
    browser.close()
