"""Generate the 1200x630 link preview cards in media/og/ (not committed).

The deploy workflow runs this before the Jekyll build. Each post gets
media/og/<slug>.png, which _layouts/page.html references by itself.
Needs `pip install playwright` and an installed Google Chrome.
"""

import base64
import html
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path("media/og")
HOME = "Computer vision and 3D geometry, shipped"


def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(Path(path).read_bytes()).decode()


def cards():
    yield "home", HOME
    for path in sorted(Path("_posts").glob("*.md")):
        front = path.read_text(encoding="utf-8").split("---")[1]
        title = re.search(r"^title:\s*(.+?)\s*$", front, re.M).group(1).strip("\"'")
        # Long titles drop their subtitle so they stay readable as a thumbnail;
        # the full title is shown as text next to the preview anyway.
        if len(title) > 40 and ":" in title:
            title = title.split(":")[0]
        yield path.stem[11:], title


def page():
    font = data_uri("media/fonts/Montserrat-ExtraBold.ttf", "font/ttf")
    return f"""<style>
@font-face {{ font-family: T; src: url({font}); }}
body {{ margin: 0; width: 1200px; height: 630px; display: flex; font-family: T; background: #fff; }}
#box {{ width: 860px; height: 630px; box-sizing: border-box; padding: 56px 36px 56px 52px; background: rgb(0, 65, 170); color: #fff; display: flex; align-items: center; }}
h1 {{ margin: 0; width: 100%; line-height: 1.12; letter-spacing: -1px; text-wrap: balance; }}
#side {{ width: 340px; display: flex; align-items: center; justify-content: center; }}
img {{ width: 280px; height: 280px; border-radius: 50%; object-fit: cover; }}
</style><div id="box"><h1></h1></div><div id="side"><img src="{data_uri('profile.jpg', 'image/jpeg')}"></div>"""


# Largest size at which the title fits the blue panel without breaking a word.
FIT = """title => {
  const h = document.querySelector('h1'), box = document.querySelector('#box');
  h.innerHTML = title;
  let size = 110;
  do { h.style.fontSize = size-- + 'px'; } while ((h.scrollHeight > box.clientHeight - 112 || h.scrollWidth > h.clientWidth) && size > 40);
  return size + 1;
}"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        tab = browser.new_page(viewport={"width": 1200, "height": 630})
        tab.set_content(page())
        tab.evaluate("document.fonts.load('100px T')")
        for slug, title in cards():
            size = tab.evaluate(FIT, html.escape(title))
            tab.screenshot(path=OUT / f"{slug}.png")
            print(f"{slug}: {size}px")
        browser.close()


if __name__ == "__main__":
    main()
