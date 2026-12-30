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
HOME = "Arnaud Bletterer"
ROLE = "Research Scientist & Team Leader"


def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(Path(path).read_bytes()).decode()


def card_first(front):
    """An optional `card_title:` line replaces the title on the card."""
    short = re.search(r"^card_title:.*$", front, re.M)
    return short.group(0) if short else front


def cards():
    yield "home", HOME
    yield "resume", "Resume"
    yield "partial-voronoi", "Partial Voronoi Diagrams"
    yield "bilateral-filter", "The Bilateral Filter"
    yield "normal-estimation", "Point Cloud Normal Estimation"
    for path in sorted(Path("_posts").glob("*.md")):
        front = path.read_text(encoding="utf-8").split("---")[1]
        title = re.search(r"^(?:card_)?title:\s*(.+?)\s*$", card_first(front), re.M).group(1).strip("\"'")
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
#box {{ width: 860px; height: 630px; box-sizing: border-box; padding: 48px 36px 40px 64px; background: rgb(0, 65, 170); color: #fff; display: flex; flex-direction: column; }}
#title {{ flex: 1; min-height: 0; display: flex; align-items: center; }}
footer {{ border-top: 2px solid rgba(255, 255, 255, .4); padding-top: 22px; font-size: 34px; }}
h1 {{ margin: 0; width: 100%; line-height: 1.12; letter-spacing: -1px; text-wrap: balance; }}
#side {{ width: 340px; display: flex; align-items: center; justify-content: center; }}
img {{ width: 280px; height: 280px; border-radius: 50%; object-fit: cover; }}
</style><div id="box"><div id="title"><h1></h1></div><footer></footer></div><div id="side"><img src="{data_uri('profile.jpg', 'image/jpeg')}"></div>"""


# Largest size at which the title fits the blue panel without breaking a word.
FIT = """([title, footer]) => {
  const h = document.querySelector('h1'), box = document.querySelector('#title');
  h.innerHTML = title;
  document.querySelector('footer').textContent = footer;
  let size = 100;
  do { h.style.fontSize = size-- + 'px'; } while ((h.scrollHeight > box.clientHeight - 48 || h.scrollWidth > h.clientWidth) && size > 40);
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
            size = tab.evaluate(FIT, [html.escape(title), ROLE if slug == "home" else HOME])
            tab.screenshot(path=OUT / f"{slug}.png")
            print(f"{slug}: {size}px")
        browser.close()


if __name__ == "__main__":
    main()
