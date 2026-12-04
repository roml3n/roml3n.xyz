# Case study rewrite: review, format, plan

Goal: every case study should land in **under 10 seconds** for a recruiter or hiring manager (what was it, what did I own, did it work), then reward a designer who keeps reading (why I made each call).

---

## 1. What the reference case studies do best

| Case study | Best at | Steal this |
|---|---|---|
| **Sam Cheng: Multiply** | Shipped impact, told calmly | Metrics as a payoff moment (`4×`, `126 → 427`, `<50% → ~95%`) plus a week-by-week chart and a real user quote. Every image has a label (`Before ·`, `After ·`, `Exploration ·`) and a caption that states the point. Numbered chapters with a sticky chapter pill. A reflections section that gives real lessons ("New doesn't always mean most important"). |
| **Rachel Chen: OpenAI x Hardware** | Strategic framing | Sets up the *business* problem before the UI ("ChatGPT is at the top of the stack"). Gives the tradeoff its own section: "Trading memory for privacy… a trade-off we're willing to make." Sticky left-side TOC. |
| **Rachel Chen: Notion** | Showing decisions | A two-beat setup: "Custom Agents are powerful…" / "…but with that power comes a setup problem." A clear "My role" beat. Explorations shown side by side, then **"Decision 1 / Decision 2"**, each with the rejected option → the chosen option. |
| **Bill Guo: NCS** | Hero that sells itself | Title + proof line: *"Designing a tool that makes design process visible. From a blank brief to 100+ beta signups."* A meta row that includes **Status**. The solution comes *before* the research, so the payoff is up front. Shows a **rejected direction and why it failed**. Headings are full sentences. |
| **Xhulia: Aria** | The 10-second test | The headline *is* the result: "A design system that stopped UI debates and helped 4 product teams ship faster." A **Problems / Solution / Results** three-column strip above the fold. Punchy reframe: "It didn't have a design system problem. It had a decision problem." Bold key phrases for skimmers. A personal voice ("Shocker.") that stays credible. |
| **Priyansh: LinkedIn** | Defending odd decisions | "But why introduce friction?" names the obvious objection and answers it. Opens with "why would the business do this?" When there are no real numbers, it lists **how success would be measured**. (Weaker: very long, and content repeats.) |

### Patterns all the strong ones share
1. **The headline states the outcome or the tension**, never just the project name.
2. **Role, team, timeline and status are visible without scrolling.**
3. **Read only the headings and you still get the whole story.** Headings are claims ("Documentation alone wasn't enough to drive adoption"), not labels ("Documentation").
4. **Decisions, not phases.** They organise the page around the 2–4 calls that mattered, not around Discovery → IA → UI.
5. **Every image earns its place with a caption that says what to notice.**
6. **One honest tradeoff or constraint.** This signals seniority.
7. **Proof at the end:** numbers, a quote, or a "shipped" status, then 2–3 short lessons.

---

## 2. How mine compare

### Bigstore: weakest right now
| Issue | Where |
|---|---|
| The hero sells adjectives ("visually stunning", "boost engagement") with no outcome or proof | `bigstore/Hero.tsx` |
| The Overview is a goal ("Redesign… generating more sales"), not a result | `bigstore/page.tsx` ProjectInfo |
| Headings are cute but carry no information: "Ask and ye shall be answered...", "Modern problems require modern solutions" | `page.tsx` |
| Problems and solutions are **two parallel 4-card grids**, so the reader has to match them up and still never learns *why* | `page.tsx` |
| **Copy bug:** the "Product reviews" problem card repeats the product-descriptions text | `page.tsx` |
| No decisions, no tradeoffs, no rejected ideas | — |
| Ends with **10 uncaptioned images** and alt text "Final Visual" ×10 | `ImagesSection.tsx` |
| No outcome, metrics, status (did it ship?) or reflection. The Figma link is labelled `[deprecated]` | — |

**A 10-second skim says:** "An e-commerce redesign with some interviews. Not sure what they did or whether it worked."

### Pawa website: strong bones, needs restructuring
| Issue | Where |
|---|---|
| ✅ The hero already states +28% weekly visits and 4 AI events. Keep that energy | `pawa-website/Hero.tsx` |
| **Copy-paste bugs:** the Overview is Bigstore's text, and Team/Timeline look like Bigstore's too. "Delivering solo" in Proud Of contradicts the team listed | `pawa-website/page.tsx` ProjectInfo |
| Hero image alt is "Big Store Screenshot"; the component is still named `BigStore` | `Hero.tsx`, `page.tsx` |
| Ordered as a **process checklist** (Discovery → Competitive → IA → Visual), so it reads as "what I did", not "why" | `page.tsx` |
| "Responsibility" is a list of 10 activities; it doesn't say what I *owned* | `page.tsx` |
| The Visual Design paragraph crams 6 ideas into one block (hero animation, bento, illustrations, Framer, handoff, a11y) | `page.tsx` |
| Captions are labels ("Heuristic findings", "section highlights"), not insights | `page.tsx` |
| The impact sits in a sidebar bullet list instead of a payoff section; the end has emoji headings | `page.tsx` |

**A 10-second skim says:** "A marketing site redesign, +28% visits, nice visuals." That's good, but nothing yet says *why I'm a strong designer*.

---

## 3. The format ("Rome format")

### A. Above the fold (the 10-second zone)
```
[Eyebrow]   Company · Type (e.g. "Pawa IT · Marketing website")
[H1]        Outcome or tension as a sentence. ≤ 12 words.
[Proof]     One line with the strongest number/status. "+28% weekly visits in 2 months."
[Meta row]  Role · Team · Timeline · Status (Shipped / Live)  [See live ↗]
[Hero img]  The shipped product, not a mockup collage.
```

### B. TL;DR strip: three columns (from Xhulia)
**Problem** (1–2 lines) · **What I did** (2–3 bullets) · **Result** (numbers/status)
→ A recruiter can stop here and still know the whole story.

### C. Story (for hiring managers and designers)
Numbered chapters with a sticky section nav. Every heading is a full sentence.

| # | Section | Content rules | Borrowed from |
|---|---|---|---|
| 01 | **Context & my role** | What the company/product is, who it's for, why now. Then one paragraph on what *I* owned vs. the team. | Sam, Rachel (Notion) |
| 02 | **The problem** | Frame it as a tension or reframe ("X, but Y"). One *before* screenshot with a caption. Business stakes + user stakes. | Xhulia, Rachel |
| 03 | **What I found** | Research, condensed: method in one line, 2–3 insights written as headline sentences, at most one real quote. | Bill, Sam |
| 04–06 | **Key decisions** (2–4) | For each: **Decision as a headline → why → what I tried/rejected → before/after visual with caption.** Name the objection where relevant ("But why add friction?"). | Rachel (Notion), Bill, Priyansh |
| 07 | **Constraints & tradeoffs** | One honest tradeoff: what I gave up, and why it was worth it. | Rachel (OpenAI), Xhulia |
| 08 | **Outcome** | Big-number callouts + a short line of context + a stakeholder/user quote. No hard data? Use status + proxy metrics + "how I'd measure success". | Sam, Xhulia, Priyansh |
| 09 | **What I learned** | 2–3 lessons as sentence headlines, one short paragraph each. | Sam, Bill |
| — | **Final gallery (optional)** | Curated, captioned, ≤ 6 images. Never an uncaptioned dump. | — |
| — | **Next case study** | A link to keep them on the site. | Bill, Xhulia |

### D. Writing rules
- **"I" for what I owned, "we" for team work.** Be explicit about ownership.
- Paragraphs are **≤ 3 sentences**. Bold the one phrase a skimmer should catch.
- **Lead with the why**, e.g. "To stop execs bouncing, I…" rather than "I designed a mega menu…".
- Cut adjectives that can't be proven ("stunning", "seamless", "invaluable").
- Captions use the `Label · what to notice` pattern: `Before · Products were buried 3 clicks deep`.
- Numbers appear early (hero/TL;DR) and again as the payoff (Outcome).
- Keep the voice warm and a bit personal (a little Xhulia), not corporate.

### E. Layout and components to build (reusable across all case studies)
| Component | Purpose |
|---|---|
| `CaseHero` | Eyebrow, H1, proof line, meta row with Status, CTA(s), hero image |
| `TLDRStrip` | Problem / What I did / Result columns |
| `SectionNav` | Sticky numbered chapter nav (desktop sidebar or bottom pill) |
| `Chapter` | Number + sentence heading + body, with a narrow ~680px text column |
| `Figure` | Wide image breaking out of the text column + `Label · caption` |
| `BeforeAfter` | Paired images, labelled Before/After (or a toggle/slider) |
| `Decision` | "Decision N" eyebrow, headline, why, rejected option vs. chosen option |
| `MetricRow` | 2–3 big-number callouts with one-line context |
| `PullQuote` | User/stakeholder quote with name and role |
| `NextProject` | Footer card linking to the next case study |

These replace or upgrade `ProjectInfo`, `CaseSection`, `WorkProblemsCard` and `CaseImageCarousel`. Existing assets are reused.

---

## 4. Rewrite plan

1. **Build the shared components** above. Visual direction stays consistent with the current site.
2. **Pawa website first.** It has the most real data, so it becomes the reference implementation.
   - Fix the copy-paste bugs (overview, team, timeline, alt text, component name)
   - Proposed skeleton:
     - H1: *"Repositioning Pawa IT as an AI partner, starting with the website"*, with proof line *"+28% weekly visits and 4 AI events in 2 months"*
     - 01 Context: Pawa IT, a Google Cloud partner pivoting to AI; I led the redesign end-to-end
     - 02 Problem: "The business had moved on to AI. The website hadn't." (homepage-before)
     - 03 Found: stakeholder goal map, heuristic + competitor review, condensed into 2–3 insights
     - Decision 1: Three pillars (Products / Solutions / Resources) instead of a flat menu (sitemap before → after, mega menu)
     - Decision 2: Modular bento blocks so marketing can ship campaigns without me
     - Decision 3: A custom illustration system instead of stock imagery, to look like an AI company (illustrations)
     - 07 Tradeoff: *to be filled in by Rome*
     - 08 Outcome: +28%, 4 events, demo requests, a stakeholder quote
     - 09 Learned: 2–3 lessons
3. **Draft copy in markdown first** (`docs/case-studies/pawa.md`) → Rome reviews → then implement in code.
4. **Bigstore second.** It needs the most new info from Rome (see questions). Merge the problem/solution grids into decision chapters, fix the reviews-card bug, and caption or trim the gallery to ≤ 6.
5. **Then Tucheze, Waya SSN and Waya Business**, one at a time with the same loop: draft → review → build.
6. For each page: check that the hero and TL;DR read in under 10s on mobile and desktop (screenshot check).
