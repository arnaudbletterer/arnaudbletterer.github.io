---
layout: page
title: "Specify the Need, Not the Solution"
subtitle: "When the implementation takes minutes, the time you save belongs to the problem statement."
description: "Why agent-speed implementation moves the real engineering effort upstream: writing a one-page need and an acceptance oracle before building, and treating fast drafts as experiments rather than deliverables."
date: 2026-12-30
image: /media/og/specify-the-need-not-the-solution.png
highlights:
  - "📋 Methodology"
  - "🚀 Strategy"
takeaways:
  - "Prompting an agent with a solution returns a polished answer to a question nobody checked; the technical part is no longer the risky part."
  - "A minute of coding is the cheapest way to discover how vague the need was, as long as the draft is treated as an experiment."
  - "A one-page need (who is affected, what goes wrong, what done looks like) plus a mechanical acceptance oracle is the artifact worth writing carefully."
  - "Decide early whether a draft is a throwaway or a keeper, and log the decision, because cheap code is still expensive to own."
---

A colleague describes a problem on Monday morning. By lunch there is a working implementation: a function, a command, a few tests, even a short README. It runs on the sample input and the output looks right.

On Wednesday we discover that it solves a slightly different problem. The sample was tidy, the real inputs are not. The metric we optimized is not the one the client reads. The output format was a guess. Nothing is technically wrong, and all of it has to be redone.

This is the new shape of failure in R&D. For a decade, the hard part was making the thing work, and most of our methods (specs, estimates, design reviews) were built to protect that expensive step. Agents changed the price. The technical part, the one we trained for, can now often be solved in minutes. The part that never got cheaper is knowing which problem deserved those minutes.

The reflex is to keep prompting with solutions: use this algorithm, add this option, port this module. The better move is to spend the saved time upstream, on the need itself. This article is about what that looks like in practice.

---

## 1. Build to Learn What You Did Not Know

> **The Problem:** A fast, plausible implementation answers the question as it was written, not the question that was meant. The gap only shows up once something runs.

When implementation was slow, we protected ourselves with long specifications, because a wrong guess cost weeks. Now a wrong guess costs ten minutes, which changes the economics in a useful way: building is the cheapest probe we have for finding the holes in our own understanding.

The first draft is therefore not a deliverable. It is a question put to reality. Running it on one real, ugly input tells you more about the need than another hour of discussion: which cases were forgotten, which numbers matter, which constraint nobody mentioned.

The trap is to confuse the probe with the answer. A draft that runs on a sample looks finished, and a finished-looking thing creates momentum. Teams then polish, extend and merge what should have been read once and thrown away.

* **✕ The Naive Trap (Solution-First Prompting):** "Add a cache to speed up this step." The agent delivers exactly that, quickly and well, whether or not this step was where users were losing their time.
* **✓ The Industrial Pattern (Need-First Probing):** "On large projects, users wait so long for their report that they stop checking it; it should be ready before they have finished reviewing their inputs." The first draft is judged against that sentence, on real projects, and is allowed to prove the approach wrong.

## 2. The One-Page Need and the Acceptance Oracle

> **The Architectural Rule:** Write the need and the oracle before the code, and write them carefully. They are the only artifacts whose quality the agent cannot compensate for.

When code is cheap, the specification stops being bureaucracy and becomes the most valuable thing left to write. It does not need to be long. One page is enough, and the loop around it is simple:

{% include diagrams/need-loop.html %}

The page has four parts:

* **The need:** who is affected, what currently goes wrong, and what the situation looks like in their words rather than ours.
* **The non-goals:** what we are explicitly not solving, which is what keeps a cheap draft from growing into a platform.
* **The oracle:** a deterministic check that says whether the result is acceptable, on real data: a golden dataset, a tolerance, a regression threshold. This is the same [fixed gate](/2026/09/29/shrink-the-loop-keep-the-gate.html) as before, now written before the first draft instead of after it.
* **The kill criterion:** the result that would make us stop and drop the idea.

The oracle is where domain expertise matters most. An agent can write a hundred tests, but deciding that the error must be measured where the user actually looks and not averaged over everything, or that a 2 percent slowdown on large inputs is unacceptable, is judgment that comes from knowing the product and the reality of the data.

> **💡 Low-Budget / Single-Machine Setup:**
> A `NEED.md` of fifteen lines next to the code, a folder of five real and awkward input files, and a script that prints pass or fail against a tolerance. That is the whole apparatus. If you cannot write the pass condition in a sentence, the problem is not ready to be built, however easy the build is.

## 3. Throwaway or Keeper: Decide Before You Fall in Love

> **The Insight:** Cheap code is not cheap to own. Every line that survives the probe inherits maintenance, tests, documentation and a place in the product.

The cost of writing collapsed, but the cost of keeping did not. A function that exists must be understood by the next person, kept compatible with its neighbors, and explained when it disagrees with another function that also looked reasonable. Code generated in minutes can quietly add months of upkeep.

This is why the status of every draft should be decided explicitly, and early:

* **Throwaway:** written to learn. It earns the right to exist by producing a fact (this approach fails on large inputs, this input is never actually clean) and is then deleted without ceremony.
* **Keeper:** written to ship. It is rebuilt or hardened against the oracle, reviewed like any other change, and owned by someone by name.

The failure mode is the draft with no status, which drifts into production because deleting it feels wasteful. With agents, deleting is the cheapest operation we have. Regenerating a clean version from a sharper need costs minutes, while carrying a muddled one costs forever.

## 4. Keep a Decision Log, Not a Backlog

When building is nearly free, the backlog stops being a list of things we cannot afford to do and becomes a list of things we could do. It grows without limit and tells us nothing.

What helps instead is a short decision log: one line per candidate, with the need it served, the oracle used, and the outcome (shipped, dropped, parked) with the reason. It looks modest, but it carries three benefits:

* It stops the same attractive idea from being rebuilt every quarter by someone who did not know it failed.
* It trains juniors in the actual skill of the era: seeing why a "no" was right, with evidence attached.
* It keeps Occam's razor honest. The simplest solution that meets the real need is only visible if the need was written down.

---

For years we were rewarded for being able to build the thing. That skill is not obsolete, but it is no longer the scarce one. What remains scarce is the patience to say what we actually need, the discipline to define how we will know we have it, and the courage to delete a draft that works but should not exist. The people who gain the most are the ones who care about the outcome: less time lost polishing the wrong answer, and more time spent on the problems that were worth solving.

> *When the answer costs minutes, the question is where the engineering happens.*
