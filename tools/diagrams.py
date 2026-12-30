"""Draw the article diagrams as inline SVG: python tools/diagrams.py writes _includes/diagrams/*.html."""
import textwrap
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "_includes" / "diagrams"


class Svg:
    def __init__(self, name, width, height):
        self.name, self.w, self.h, self.items = name, width, height, []

    def node(self, x, y, w, h, title, sub="", kind=""):
        lines = [("t", l) for l in textwrap.wrap(title, int((w - 14) / 7.6))]
        lines += [("s", l) for l in textwrap.wrap(sub, int((w - 14) / 6.1))]
        total = sum(17 if c == "t" else 15 for c, _ in lines)
        cy, text = y + (h - total) / 2, ""
        for c, line in lines:
            step = 17 if c == "t" else 15
            text += f'<text class="{c}" x="{x + w / 2:g}" y="{cy + step - 4:g}">{line}</text>'
            cy += step
        self.items.append(f'<g class="n {kind}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10"/>{text}</g>')

    def diamond(self, cx, cy, w, h, line1, line2):
        pts = f"{cx},{cy - h / 2:g} {cx + w / 2:g},{cy} {cx},{cy + h / 2:g} {cx - w / 2:g},{cy}"
        self.items.append(f'<g class="n gate"><polygon points="{pts}"/><text class="t" x="{cx}" y="{cy - 3}">{line1}</text><text class="s" x="{cx}" y="{cy + 14}">{line2}</text></g>')

    def edge(self, *points, kind="", both=False):
        d = "M" + " L".join(f"{x:g},{y:g}" for x, y in points)
        start = f' marker-start="url(#{self.name}-a{kind})"' if both else ""
        self.items.append(f'<path class="e {kind}" d="{d}" marker-end="url(#{self.name}-a{kind})"{start}/>')

    def label(self, x, y, text, anchor="middle", kind=""):
        self.items.append(f'<text class="l {kind}" x="{x}" y="{y}" style="text-anchor:{anchor}">{text}</text>')

    def render(self, css):
        markers = "".join(
            f'<marker id="{self.name}-a{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="h {k}" d="M0,0 L10,5 L0,10 z"/></marker>'
            for k in ("", "soft"))
        return f'<svg class="{css}" viewBox="0 0 {self.w} {self.h}"><defs>{markers}</defs>{"".join(self.items)}</svg>'


def save(name, label, wide, tall):
    OUT.mkdir(exist_ok=True)
    html = f'<figure class="dia" role="img" aria-label="{label}">\n{wide.render("dia-wide")}\n{tall.render("dia-tall")}\n</figure>\n'
    (OUT / f"{name}.html").write_text(html, encoding="utf-8", newline="\n")


def need_loop():
    steps = [("The Need", "Who is affected, and how", ""), ("The Oracle", "What done means, checked by a machine", "soft-fill"),
             ("Agent Draft", "Minutes", ""), ("Real Data", "Ugly, noisy, incomplete", ""), ("Keeper", "Hardened and owned", "solid")]
    w = Svg("loop-w", 720, 170)
    for i, (t, s, k) in enumerate(steps):
        x = i * 151
        w.node(x, 2, 116, 104, t, s, k)
        if i:
            w.edge((x - 35, 54), (x, 54))
    w.label(586, 45, "pass")
    w.edge((511, 106), (511, 142), (58, 142), (58, 106), kind="soft")
    w.label(285, 160, "need was wrong: start again from the need", kind="soft")
    t = Svg("loop-t", 340, 450)
    for i, (title, sub, k) in enumerate(steps):
        y = 2 + i * 92
        t.node(20, y, 250, 62, title, sub, k)
        if i:
            t.edge((145, y - 30), (145, y))
    t.label(153, 353, "passes", "start")
    t.edge((270, 309), (305, 309), (305, 33), (270, 33), kind="soft")
    t.items.append('<text class="l soft" transform="translate(324,171) rotate(-90)">need was wrong</text>')
    save("need-loop", "The need defines the oracle, the agent drafts, real data tests the draft. If the need was wrong, start again; once the oracle passes, keep it.", w, t)


def hubris_fork():
    trigger = ("The Triggering Event", "A drop in performance, an unexplained failure or an urgent roadblock")
    bad = [("The Intuitive Leap", "I have seen this a dozen times"), ("Skip the Reality Check", "No look at baseline data"),
           ("Elaborate Initiative", "Weeks of rewrites or restructurings"), ("Negligible Outcome", "Huge effort, 2% of the real problem")]
    good = [("Falsifiable Hypothesis", "A hunch to verify before any work"), ("Five-Minute Sanity Check", "Raw measurements, logs, ground truth"),
            ("Mundane Discovery", "The real cause, often simple and local"), ("Minimal Direct Action", "The smallest change that solves it")]
    def draw(name, width, col, bh, top):
        s = Svg(name, width, top + 4 * bh + 3 * 22 + 4)
        mid, lx, rx = width / 2, col / 2, width - col / 2
        tw = min(width - 4, 430)
        s.node(mid - tw / 2, 2, tw, 62 if width > 500 else 84, *trigger)
        fork = top - 62
        s.edge((mid, fork - 26), (mid, fork))
        s.label(mid, fork + 18, "How do we treat our first intuition?", kind="strong")
        s.edge((mid, fork + 28), (lx, fork + 28), (lx, top), kind="soft")
        s.edge((mid, fork + 28), (rx, fork + 28), (rx, top))
        s.label(lx + 10, top - 12, "Hubris: skip the check" if width > 500 else "Hubris", "start", "soft")
        s.label(rx - 10, top - 12, "Humility: test first" if width > 500 else "Humility", "end")
        for x, steps, kind in ((0, bad, "muted"), (width - col, good, "")):
            for i, (t, sub) in enumerate(steps):
                y = top + i * (bh + 22)
                k = kind or ("solid" if i == 3 else "soft-fill")
                s.node(x + 1, y, col - 2, bh, t, sub, k)
                if i:
                    s.edge((x + col / 2, y - 22), (x + col / 2, y), kind="soft" if kind else "")
        return s
    save("hubris-fork", "After a triggering event, hubris skips the check and ends in a negligible outcome; humility tests a hypothesis and ends in a minimal direct action.",
         draw("fork-w", 720, 330, 58, 154), draw("fork-t", 340, 164, 112, 176))


def orchestration():
    workers = [("Scout / Researcher", "Read-only codebase mapper"), ("Builder / Implementer", "Surgical edits in an isolated sandbox"),
               ("Verifier / Adversary", "Compiles, runs tests, benchmarks")]
    oracle = ("Deterministic Oracle", "Compilers, golden suites, linters")
    w = Svg("orch-w", 720, 336)
    w.node(0, 8, 160, 56, "Human Engineer")
    w.edge((160, 36), (228, 36)); w.label(194, 28, "defines")
    w.node(228, 8, 170, 56, "Upfront Contract")
    w.edge((398, 36), (470, 36)); w.label(434, 28, "constrains")
    w.node(470, 2, 210, 68, "Supervisor Agent", "Holds the goal and state", "solid")
    for i, (t, sub) in enumerate(workers):
        w.node(i * 240, 152, 204, 72, t, sub, "soft-fill")
    # fan-out bus
    w.edge((540, 70), (540, 112), (122, 112), (122, 152))
    w.edge((540, 112), (342, 112), (342, 152))
    w.edge((582, 70), (582, 152))
    w.label(440, 104, "dispatches 3 tasks")
    w.edge((60, 152), (60, 90), (490, 90), (490, 70), kind="soft"); w.label(68, 83, "returns interface map", "start", "soft")
    w.node(240, 272, 444, 62, *oracle, kind="gate")
    w.edge((342, 224), (342, 272)); w.label(350, 252, "patch", "start")
    w.edge((582, 224), (582, 272)); w.label(590, 252, "invariants", "start")
    w.edge((684, 303), (708, 303), (708, 36), (680, 36), kind="soft")
    w.items.append('<text class="l soft" transform="translate(718,190) rotate(-90)">diagnostics, exit 0</text>')
    t = Svg("orch-t", 340, 590)
    t.node(50, 2, 220, 44, "Human Engineer"); t.edge((160, 46), (160, 70)); t.label(168, 62, "defines", "start")
    t.node(50, 70, 220, 44, "Upfront Contract"); t.edge((160, 114), (160, 138)); t.label(168, 130, "constrains", "start")
    t.node(30, 138, 260, 62, "Supervisor Agent", "Holds the goal and state", "solid")
    for i, (title, sub) in enumerate(workers):
        y = 228 + i * 90
        t.node(40, y, 250, 70, title, sub, "soft-fill")
        t.edge((30, 170), (14, 170), (14, y + 35), (40, y + 35))
    t.node(30, 516, 260, 62, *oracle, kind="gate")
    t.edge((290, 353), (306, 353), (306, 516 - 14), (250, 516 - 14), (250, 516))
    t.edge((290, 443), (306, 443))
    t.edge((290, 547), (326, 547), (326, 170), (290, 170), kind="soft")
    t.edge((290, 263), (298, 263), (298, 186), (290, 186), kind="soft")
    save("orchestration", "A human defines an upfront contract that constrains a supervisor agent. The supervisor dispatches a scout, a builder and a verifier. The scout returns an interface map; the builder and verifier report to a deterministic oracle, which answers the supervisor.", w, t)


def autonomy_gate():
    dims = [("Blast Radius and Reversibility", "Leaf utilities vs. core shared state"), ("Task Determinism", "Binary pass/fail vs. fuzzy exploration"),
            ("Harness Maturity", "Exhaustive test benches vs. fragile baselines")]
    yes = ("Headless Delegation", "Autonomous execution in isolated Git worktrees")
    no = ("Supervised Collaboration", "Plan review and human-in-the-loop pairing")
    w = Svg("gate-w", 720, 350)
    for i, d in enumerate(dims):
        w.node(i * 250 + 1, 2, 218, 78, *d)
    w.edge((110, 80), (110, 100), (360, 100), (360, 118)); w.edge((610, 80), (610, 100), (360, 100), (360, 118)); w.edge((360, 80), (360, 118))
    w.diamond(360, 166, 280, 96, "Autonomy gate", "all three favorable?")
    w.edge((220, 166), (150, 166), (150, 266)); w.label(162, 222, "yes: all favorable", "start")
    w.edge((500, 166), (570, 166), (570, 266), kind="soft"); w.label(558, 222, "no: any one constrained", "end", "soft")
    w.node(10, 266, 280, 80, *yes, kind="solid"); w.node(430, 266, 280, 80, *no)
    t = Svg("gate-t", 340, 540)
    for i, d in enumerate(dims):
        t.node(40, 2 + i * 82, 260, 68, *d)
    for i in range(3):
        t.edge((40, 36 + i * 82), (18, 36 + i * 82), (18, 270), (170, 270), (170, 282))
    t.diamond(170, 330, 270, 96, "Autonomy gate", "all three favorable?")
    t.edge((170, 378), (170, 420), (85, 420), (85, 440)); t.label(85, 412, "yes")
    t.edge((305, 330), (322, 330), (322, 420), (255, 420), (255, 440), kind="soft"); t.label(255, 412, "no", kind="soft")
    t.node(2, 440, 162, 98, *yes, kind="solid"); t.node(176, 440, 162, 98, *no)
    save("autonomy-gate", "Three dimensions feed an autonomy gate. If all are favorable, delegate headless; if any is constrained, collaborate under supervision.", w, t)


def contract():
    steps = [("Human Architect", "Domain intent", ""), ("Upfront Contract", "Deliverable specs and invariants", "soft-fill"),
             ("Supervisor Agent", "Strategy and delegation", "solid"), ("Verification Oracle", "Deterministic gatekeeper", "gate")]
    w = Svg("contract-w", 720, 196)
    for i, (title, sub, k) in enumerate(steps):
        x = i * 193
        w.node(x, 38, 140, 82, title, sub, k)
        if i:
            w.edge((x - 53, 79), (x, 79))
    for x, text in ((166, "bounds"), (359, "guides"), (552, "submits")):
        w.label(x, 70, text)
    w.edge((649, 120), (649, 156), (480, 156), (480, 120), kind="soft"); w.label(564, 173, "pass or fail (exit 0 or 1)", kind="soft")
    w.edge((430, 38), (430, 12), (70, 12), (70, 38)); w.label(251, 30, "verified delivery")
    t = Svg("contract-t", 340, 366)
    for i, (title, sub, k) in enumerate(steps):
        y = 2 + i * 100
        t.node(50, y, 224, 62, title, sub, k)
        if i:
            t.edge((162, y - 38), (162, y))
    for y, text in ((88, "bounds"), (188, "guides"), (288, "submits")):
        t.label(170, y, text, "start")
    t.edge((274, 333), (308, 333), (308, 233), (274, 233), kind="soft")
    t.items.append('<text class="l soft" transform="translate(326,283) rotate(-90)">pass or fail</text>')
    t.edge((50, 233), (26, 233), (26, 33), (50, 33))
    t.items.append('<text class="l" transform="translate(18,133) rotate(-90)">verified delivery</text>')
    save("contract", "The architect sets bounds in an upfront contract that guides a supervisor agent. The supervisor submits deliverables to an oracle, which answers pass or fail; verified work returns to the architect.", w, t)


def forensic():
    steps = [("Human Engineer", "Isolates a minimal reproducer and logs"), ("AI Investigator", "Traces code paths and forms hypotheses"),
             ("Human Judgment", "Filters leads with domain context"), ("Targeted Fix and Tests", "Drafts a minimal patch and regression suite")]
    kinds = ["", "soft-fill", "", "soft-fill"]
    w = Svg("forensic-w", 720, 232)
    for (x, y), s, k in zip([(40, 2), (460, 2), (460, 158), (40, 158)], steps, kinds):
        w.node(x, y, 220, 72, *s, kind=k)
    w.edge((260, 38), (460, 38)); w.label(360, 29, "failing case + code")
    w.edge((570, 74), (570, 158)); w.label(560, 120, "candidate root causes", "end")
    w.edge((460, 194), (260, 194)); w.label(360, 185, "confirmed root cause")
    w.edge((150, 158), (150, 74)); w.label(160, 120, "automated verification", "start")
    t = Svg("forensic-t", 340, 392)
    for i, (s, k) in enumerate(zip(steps, kinds)):
        t.node(10, 2 + i * 106, 270, 72, *s, kind=k)
    for i, text in enumerate(("failing case + code", "candidate root causes", "confirmed root cause")):
        t.edge((145, 74 + i * 106), (145, 108 + i * 106)); t.label(153, 95 + i * 106, text, "start")
    t.edge((280, 356), (308, 356), (308, 38), (280, 38))
    t.items.append('<text class="l" transform="translate(326,197) rotate(-90)">automated verification</text>')
    save("forensic", "A loop: the engineer hands a failing case to an AI investigator, judges the candidate causes, then a targeted fix is verified automatically.", w, t)


def mentorship():
    roles = [("Senior Architect", "System invariants and taste", "solid"), ("Apprentice Engineer", "Contract design and verification", "soft-fill"),
             ("Autonomous Agent Pool", "Scaffolding and boilerplate", "")]
    w = Svg("mentor-w", 720, 138)
    for i, (title, sub, k) in enumerate(roles):
        w.node(i * 280, 2, 160, 84, title, sub, k)
    w.edge((160, 44), (280, 44), both=True); w.label(220, 35, "Socratic guidance"); w.label(220, 60, "editorial review")
    w.edge((440, 44), (560, 44), both=True); w.label(500, 35, "prompt steering"); w.label(500, 60, "invariant gates")
    w.edge((640, 86), (640, 114), (80, 114), (80, 86), kind="soft"); w.label(360, 132, "synthesized artifacts", kind="soft")
    t = Svg("mentor-t", 340, 300)
    for i, (title, sub, k) in enumerate(roles):
        t.node(20, 2 + i * 116, 260, 64, title, sub, k)
    t.edge((150, 66), (150, 118), both=True); t.label(158, 89, "Socratic guidance", "start"); t.label(158, 104, "editorial review", "start")
    t.edge((150, 182), (150, 234), both=True); t.label(158, 205, "prompt steering", "start"); t.label(158, 220, "invariant gates", "start")
    t.edge((280, 266), (308, 266), (308, 34), (280, 34), kind="soft")
    t.items.append('<text class="l soft" transform="translate(326,150) rotate(-90)">synthesized artifacts</text>')
    save("mentorship", "The senior architect guides an apprentice, who steers a pool of agents; the artifacts they produce flow back to the architect.", w, t)


def shrink_loop():
    steps = [("Intent", "One clear, small outcome", ""), ("Agent Draft", "Minutes, not days", "soft-fill"),
             ("Fixed Gate", "Tests, oracle, review", "gate"), ("Merge", "Small, reversible", "solid")]
    w = Svg("shrink-w", 720, 160)
    for i, (title, sub, k) in enumerate(steps):
        x = i * 190
        w.node(x, 42, 150, 66, title, sub, k)
        if i:
            w.edge((x - 40, 75), (x, 75))
    w.label(550, 66, "pass")
    w.edge((455, 42), (455, 16), (265, 16), (265, 42), kind="soft"); w.label(360, 10, "fail: back to the draft", kind="soft")
    w.edge((645, 108), (645, 136), (75, 136), (75, 108), kind="soft"); w.label(360, 154, "next intent", kind="soft")
    t = Svg("shrink-t", 340, 362)
    for i, (title, sub, k) in enumerate(steps):
        y = 2 + i * 98
        t.node(50, y, 224, 62, title, sub, k)
        if i:
            t.edge((162, y - 36), (162, y))
    t.label(170, 283, "pass", "start")
    t.edge((274, 229), (308, 229), (308, 131), (274, 131), kind="soft")
    t.items.append('<text class="l soft" transform="translate(326,180) rotate(-90)">fail</text>')
    t.edge((50, 327), (26, 327), (26, 33), (50, 33), kind="soft")
    t.items.append('<text class="l soft" transform="translate(18,180) rotate(-90)">next intent</text>')
    save("shrink-loop", "An intent becomes an agent draft, which must pass a fixed gate before merging. On failure it goes back to the draft; after merge comes the next intent.", w, t)


if __name__ == "__main__":
    need_loop(); hubris_fork(); orchestration(); autonomy_gate(); contract(); forensic(); mentorship(); shrink_loop()
