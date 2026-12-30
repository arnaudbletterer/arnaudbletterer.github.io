"""Copy the resume's text and the article titles into the slide deck.

resume.md, _includes/resume_opening.html, _layouts/home.html (open source) and _posts/ are
the source; deck/slides.md only keeps the layout. Their images are copied into deck/public. The deploy workflow runs this before building the deck.
"""
import datetime
import glob
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://arnaudbletterer.github.io"


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def inline(text):
    """The little Markdown the resume uses, as HTML."""
    text = re.sub(r"\*(\[[^\]]*\]\([^)]*\)(?:\{[^}]*\})?)\*", r"\1", text)
    return re.sub(r"\[([^\]]*)\]\(([^)]*)\)(?:\{[^}]*\})?", r'<a href="\2" target="_blank">\1</a>', text)


def plain(html):
    return re.sub(r"<[^>]+>", "", html).strip()


def one(pattern, text):
    return re.search(pattern, text, re.S).group(1).strip()


def cells(table):
    """Rows of a Markdown table, without the alignment row."""
    rows = [[c.strip().strip("`").replace("**", "") for c in line.strip().strip("|").split("|")]
            for line in table.splitlines() if line.startswith("|")]
    return [r for r in rows if not r[0].startswith(":-")]


def block(css_class, resume):
    return one(rf'<div class="{css_class}"[^>]*>(.*?)</div>', resume)


resume = read("resume.md")
opening = read("_includes/resume_opening.html")

jobs = []
for head, org, bullets in re.findall(
        r'<div class="cv-job-head">(.*?)</div>\s*<p class="cv-org">(.*?)</p>(.*?)</div>', resume, re.S):
    jobs.append({
        "title": one(r"<h3>(.*?)</h3>", head),
        "when": one(r'class="cv-date">(.*?)</span>', head),
        "org": plain(org),
        "bullets": [inline(b) for b in re.findall(r"^\* (.*?)\s*$", bullets, re.M)],
    })


def roles(some):
    return "".join(
        f'<section class="role"><div class="role-head"><b>{j["title"]}</b><span class="when">{j["when"]}</span></div>'
        f'<p class="org">{j["org"].replace("Jan 2026", "January 2026").replace("Mar 2023", "March 2023").replace("Dec 2025", "December 2025")}</p>'
        f'<ul>{"".join(f"<li>{b}</li>" for b in j["bullets"])}</ul></section>'
        for j in some)


intro = one(r'<div id="webaddress">.*?</div>(.*?)\n>', resume).split("\n\n")
first, rest = intro[0].split(". ", 1)
quote = re.search(r"^> \*(.*)\*\s*$", resume, re.M).group(1)
cite = plain(one(r"<cite>(.*?)</cite>", resume).replace("<em>", "\0").replace("</em>", "\1")).lstrip("— ")
cite = cite.replace(" (recorded", ", recorded").replace(")", "").replace("\0", "<i>").replace("\1", "</i>")
timeline = "".join(
    f'<li><span class="year">{year}</span><b>{title}</b><span>{re.sub(r" *\([^)]*\)", "", job["org"])}</span></li>'
    for (year, title), job in zip(re.findall(r"<b>(\d{4})</b>(.*?)</a>", opening), reversed(jobs)))
facts = "".join(f"\n<li><b>{a}</b>{b.strip()}</li>"
                for a, b in re.findall(r"<li><strong>(.*?)</strong>(.*?)</li>", opening))
skills = "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in cells(block("skills-table", resume)) if k)
spoken = ", ".join(c.replace(":", "").replace(" speaker", "")
                   for row in cells(block("languages-table", resume)) for c in row)
education = "".join(f"<div><dt>{year}</dt><dd>{what}</dd></div>"
                    for what, year in cells(block("education-table", resume)))
hobbies = ", ".join(inline(h) for h in re.findall(r"^\* (.*?)\s*$", one(r'id="miscellaneous">.*?</h2>(.*?)</section>', resume), re.M))
publications = "".join(
    f'<li><span class="when">{year}</span><div><b>{title}</b><span>{venue}</span></div></li>'
    for year, title, venue in re.findall(
        r'class="pub-year"><code>(.*?)</code>.*?class="pub-title">(.*?)</div>.*?class="pub-venue">(.*?)</div>', resume, re.S))
def picture(path):
    """Copy one of the site's images into the deck and return its address there."""
    target = ROOT / "deck/public" / path
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(ROOT / path, target)
    return "/" + path


# The slides import these, so they are copied next to them rather than kept twice.
for source in ("profile.jpg", "media/bilateral_teaser.jpg", "media/normals_teaser.jpg", "media/voronoi_teaser.png",
               "media/scan-scales.webp"):
    (ROOT / "deck/assets").mkdir(exist_ok=True)
    shutil.copyfile(ROOT / source, ROOT / "deck/assets" / pathlib.Path(source).name)

# Jekyll leaves out posts dated in the future, so the deck does too.
today = datetime.date.today().isoformat()
posts = [p for p in map(pathlib.Path, sorted(glob.glob(str(ROOT / "_posts" / "*.md")), reverse=True))
         if p.stem[:10] <= today]
essays = ""
for path in posts[:6]:
    title = re.search(r'^title: *"?(.*?)"?\s*$', path.read_text(encoding="utf-8"), re.M).group(1)
    year, month, day, slug = path.stem.split("-", 3)
    when = datetime.date(int(year), int(month), int(day))
    essays += (f'<li><a href="{SITE}/{year}/{month}/{day}/{slug}.html" target="_blank">'
               f'<img src="{picture(f"media/covers/{slug}.svg")}" alt="">'
               f'<span class="when">{when.day} {when:%B %Y}</span><b>{title}</b></a></li>')
all_essays = f'<a href="{SITE}/articles.html" target="_blank">All {len(posts)} essays on the website →</a>'

home = read("_layouts/home.html")
tools = "".join(
    f'<li><a href="{url}" target="_blank"><img src="{picture(image)}" alt="{alt}"><b>{name}</b></a><span>{text}</span></li>'
    for url, image, alt, name, text in re.findall(
        r'<a href="(https://[^"]+)"[^>]*>\s*<img src="\{\{ \'/([^\']+)\'[^"]*" alt="([^"]*)"[^>]*>\s*<h3>(.*?)</h3>\s*</a>\s*<p>(.*?)</p>',
        one(r'<ul class="oss">(.*?)</ul>', home), re.S))
assert tools, "_layouts/home.html: no open source projects found"

deck = read("deck/slides.md")


def put(opening_tag, closing_tag, content, count=1):
    """Replace what sits between two tags; fail loudly if the slide was restructured."""
    global deck
    deck, found = re.subn(rf"({opening_tag}).*?({closing_tag})",
                          lambda m: m.group(1) + content + m.group(2), deck, count=count, flags=re.S)
    assert found == count, f"deck/slides.md: {opening_tag} not found"


put('<div class="role-line">', "</div>", one(r'class="cv-role">(.*?)</p>', opening))
put('<div class="fields">', "</div>", one(r'class="cv-fields">(.*?)</p>', opening))
put('<ul class="facts">', "\n</ul>", facts)
put('<p class="lead">', "\n</main>",
    f"{first}.</p>\n<p>{rest}</p>\n" + "\n".join(f"<p>{p.strip()}</p>" for p in intro[1:] if p.strip()))
put("<blockquote>", "</blockquote>", quote)
put('<div class="by">', "</div>", cite)
put('<ol class="timeline">', "</ol>", timeline)
employment = iter([roles(jobs[:-2]), roles(jobs[-2:])])
deck, found = re.subn(r'(<div class="title">Employment</div></header>\n<main>\n).*?(\n</main>)',
                      lambda m: m.group(1) + next(employment) + m.group(2), deck, flags=re.S)
assert found == 2, "deck/slides.md: expected two Employment slides"
put(r'<div class="title">Skills</div></header>\n<main>\n<dl>', "</dl>",
    f"{skills}<div><dt>Spoken</dt><dd>{spoken}</dd></div>")
put(r'<div class="title">Education</div></header>\n<main>\n<dl>', "</dl>", education)
put(r'<div class="subtitle">Outside work</div>\n<p>', "</p>", hobbies[:1].upper() + hobbies[1:] + ".")
put('<ul class="pubs">', "</ul>", publications)
put('<ul class="essays">', "</ul>", essays)
put('<p class="more all-essays">', "</p>", all_essays)
put('<ul class="tools">', "</ul>", tools)

(ROOT / "deck/slides.md").write_text(deck, encoding="utf-8", newline="\n")
