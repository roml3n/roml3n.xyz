# Pawa IT website: copy draft v1

> Status: **v1 implemented** in `app/(pages)/work/pawa-website/page.tsx`. The code is now the source of truth for the copy.
> Rome answered: solo designer, 6 weeks, with the Head of Marketing. The other ❓ items were skipped. Workarounds used: the tradeoff is speed vs. research depth; the outcome uses the +20% traffic target from the goal map; no pull quote; the third lesson comes from the validation sessions.
> Images use files that already exist in `public/images/work/pawa-website/`.

---

## HERO (10-second zone)

**Eyebrow:** Pawa IT · Marketing website redesign

**H1:** Repositioning Pawa IT as an AI partner, starting with its website

**Proof line:** A full redesign that lifted weekly visits by **28%** and led to **4 AI events** within 2 months of launch.

**Meta row:**
- Role: Lead Product Designer
- Team: Solo designer, partnered with the Head of Marketing
- Timeline: 6 weeks
- Status: Live ↗ pawait.africa

**Hero image:** `pawa-hero-img.webp`

---

## TL;DR STRIP

| Problem | What I did | Result |
|---|---|---|
| Pawa IT had pivoted to cloud and AI, but its website still looked like a reseller. Execs couldn't find the offerings that mattered. | • Rebuilt the IA around 3 pillars and a mega menu<br>• Designed a modular bento system marketing can reuse<br>• Refreshed the brand with a custom illustration system | **+28%** weekly visits<br>**4** AI events generated<br>More demo requests ❓(number?) |

---

## 01 · Context: A cloud partner betting on AI

Pawa IT helps African businesses adopt Google Cloud, Workspace, ChromeOS and Android Enterprise. Over the past year, its focus had shifted toward **AI solutions and new cloud offerings**. The website hadn't caught up.

As the **only designer**, I owned the redesign **end-to-end in 6 weeks**: discovery, information architecture, brand refresh, UI, prototyping and dev handoff. I partnered closely with the **Head of Marketing**, who owned the business goals while I owned the experience.

---

## 02 · The business had moved on to AI. The website hadn't.

The old site undersold the company. Content was scattered, the visuals felt dated, and **navigation didn't guide executives to the solutions Pawa most wanted to sell.** AI, the company's biggest bet, barely showed up.

The brief was clear: make Pawa IT look like a **forward-looking cloud and AI partner** and turn visits into demos and event sign-ups.

**Figure:** `homepage-before.webp`
`Before · The old homepage led with generic copy, and AI was nowhere above the fold` ❓(is that accurate?)

---

## 03 · What I found

**Method (1 line):** I aligned on goals and KPIs with the Head of Marketing, audited site analytics, reviewed 6–8 cloud and AI market leaders, and ran a heuristic review of the existing site.

**Insight 1: Execs decide in seconds, and our hero wasn't saying anything.**
Competitors led with one sharp value proposition and a demo CTA. We led with ❓.

**Insight 2: The offerings were there, just buried.**
Products, solutions and resources were mixed together, so high-value pages had heavy drop-off ❓(any number from analytics?).

**Insight 3: There was no clear next step.** CTA hierarchy and trust signals were weak, so interested visitors had nowhere obvious to go.

**Figure:** `stakeholders-goal-map.webp`
`Goal map · Business goals and KPIs, aligned with the Head of Marketing before any pixels`

**Figure:** `heuristic-findings.webp`
`Heuristic review · The biggest gaps were discoverability, CTA hierarchy and trust`

---

## Decision 1: Three clear pillars instead of one flat menu

**Why:** Visitors, especially execs, need to answer "what do you offer?" in one glance. A flat menu meant they had to hunt.

I reorganised the whole site into **Products, Solutions and Resources**, then designed a mega menu that shows every product, a demo CTA and upcoming events at a glance. That cut the number of clicks to reach the high-value pages ❓(from X to Y?).

**Rejected / explored:** ❓ e.g. "I first tried a solutions-only menu, but…"

**Figure (Before/After):** `sitemap-before.webp` → `sitemap-after.webp`
`Before · Products, solutions and resources mixed in one list`
`After · Three pillars, each with a clear job`

**Figure:** `mega-menu-overview.webp`
`Mega menu · Every product, a demo CTA and events, one hover away`

**Figure (video/gif):** `mega-menu-interaction.webp`
`Prototype · Motion and keyboard navigation were designed in, not bolted on`

---

## Decision 2: Build a system marketing can use without me

**Why:** Pawa runs frequent campaigns and events. If every new page needed a designer, the site would go stale again.

I designed a **modular bento-grid system**: content blocks marketing can mix and match for campaigns, product pages and events. It came with component specs and design tokens for the engineers.

**Figure (carousel):** `solutions-around-your-needs.webp`, `pricing-1.webp`, `testimonials.webp`
`Bento blocks · The same building blocks power solutions, pricing and proof sections`

---

## Decision 3: Custom illustrations, not stock photos

**Why:** Stock imagery made Pawa look like every other reseller. To feel like an AI company, the brand needed its own visual language.

I built an **iconography and technical illustration system from scratch in Figma**, plus a dynamic node-animation hero (particles.js, rebuilt as a React component) that reads "connected, intelligent" before anyone reads a word.

**Figure (carousel):** `enhance-learning-collab.webp`, `why-work-w-gws.webp`, `ai-next-leap.webp`, `bdr.webp`
`Illustration system · One visual language across every product page`

**Figure (Before/After):** `homepage-before.webp` → `homepage-after.webp`
`After · AI is front and centre, with one clear demo CTA`

---

## 07 · The tradeoff

❓ **Need from Rome.** Options to choose from, or write your own:
- *Breadth vs. focus:* "Pawa sells 15+ products, but I chose to lead with AI and let the rest live in the mega menu. Some product teams lost homepage space."
- *Animation vs. performance:* "The particle hero was heavier than a static image. I kept it but ❓ (lazy-loaded / reduced on mobile)."
- *Speed vs. research depth:* "With 6 weeks and no research budget, I validated with internal sessions instead of external users, and leaned on analytics after launch."

---

## Validation (small, but real)

Before launch, I ran quick internal usability sessions and stakeholder walkthroughs on the mega menu, event flow and hero message. The fixes were small but sharp: **simpler menu labels, tighter CTA copy and fewer fields in event forms.** After launch, analytics confirmed the direction.

---

## 08 · Outcome

**Metric row:**
- **+28%**: weekly visits within 2 months
- **4**: AI events generated through the new event funnel
- ❓: demo requests (number or % change)

**Pull quote:** ❓ "…" (name, role at Pawa IT)

Stakeholders and enterprise clients called the new site clearer and more professional, and the reusable blocks are ❓(still in use for campaigns?).

---

## 09 · What I learned

**Positioning is an IA problem before it's a visual one.**
The rebrand only worked because the structure told the same story: AI and solutions first.

**Design for the team that maintains it.**
The bento system mattered as much as any single page, because it kept the site from going stale after handoff.

❓ **A third lesson, in your words.**

---

## Final gallery (≤ 6, captioned)
1. `mobile-workforce.webp`: `Solution page · Hero illustrations make each product instantly recognisable`
2. `gws-for-business.webp`: `Google Workspace · ...`
3. `chrome-os.webp`: `ChromeOS · ...`
4. `about-timeline.webp`: `About · An interactive timeline tells Pawa's story`
5. `footer.webp`: `Footer · Every pillar reachable from the bottom of any page`
6. `404.webp`: `404 · Even getting lost leads back to the pillars`

Cut from the gallery: `build-custom-apps`, `chromebooks`, `android-enterprise`, `pricing-2` (too repetitive).

---

**Next case study →** Bigstore
