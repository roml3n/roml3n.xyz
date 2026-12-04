"use client";
import React from "react";
import Footer from "@/app/components/Footer";
import CaseImageCarousel from "@/app/components/CaseImageCarousel";
import {
  CaseHero,
  TLDRStrip,
  SectionNav,
  Chapter,
  Prose,
  Point,
  Figure,
  BeforeAfter,
  Gallery,
  MetricRow,
  Callout,
  Lessons,
  NextProject,
} from "@/app/(pages)/work/_case";

const IMG = "/images/work/pawa-website";

const NAV = [
  { id: "context", label: "Context" },
  { id: "problem", label: "Problem" },
  { id: "findings", label: "Findings" },
  { id: "decision-1", label: "Three pillars" },
  { id: "decision-2", label: "Modular system" },
  { id: "decision-3", label: "Visual identity" },
  { id: "tradeoff", label: "Tradeoff" },
  { id: "outcome", label: "Outcome" },
  { id: "learned", label: "Learnings" },
];

const PawaWebsite = () => {
  return (
    <section className="m-auto items-center w-full">
      <SectionNav items={NAV} />

      <main className="flex flex-col mt-10 md:mt-24 items-center">
        <CaseHero
          eyebrow="Pawa IT · Marketing website redesign"
          title="Repositioning Pawa IT as an AI partner, starting with its website"
          proof={
            <>
              A solo, end-to-end redesign that lifted weekly visits by{" "}
              <strong className="text-fullgrey font-medium">28%</strong> and
              generated <strong className="text-fullgrey font-medium">4 AI events</strong>{" "}
              within two months of launch.
            </>
          }
          meta={[
            { label: "Role", value: "Lead Product Designer" },
            { label: "Team", value: "Solo designer, with the Head of Marketing" },
            { label: "Timeline", value: "6 weeks" },
            { label: "Status", value: "Live" },
          ]}
          liveUrl="https://pawait.africa"
          liveLabel="See it live"
          image={{
            src: `${IMG}/pawa-hero-img.webp`,
            alt: "The redesigned Pawa IT homepage",
            width: 2324,
            height: 932,
          }}
        />

        <section className="relative w-screen bg-fullwhite py-16 md:py-24 mt-24 md:mt-32">
          <div className="w-[90%] md:w-[80%] max-w-screen-lg mx-auto flex flex-col gap-24 md:gap-32">
            <TLDRStrip
              problem={
                <>
                  Pawa IT had pivoted to cloud and AI, but its website hadn&apos;t.
                  Executives couldn&apos;t find the offerings that mattered most.
                </>
              }
              did={[
                "Rebuilt the site around three pillars and a mega menu",
                "Designed modular bento blocks that marketing reuses for campaigns",
                "Refreshed the brand with a custom illustration system",
              ]}
              results={[
                { value: "+28%", label: "weekly visits in 2 months (target was +20%)" },
                { value: "4", label: "AI events generated, plus more demo requests" },
              ]}
            />

            {/* 01 Context */}
            <Chapter id="context" eyebrow="01 · Context" title="A cloud partner betting on AI">
              <Prose>
                <p>
                  Pawa IT helps African businesses adopt Google Cloud, Workspace,
                  ChromeOS and Android Enterprise. Over the past year its focus had
                  shifted toward <strong>AI solutions and new cloud offerings</strong>.
                  The website hadn&apos;t caught up.
                </p>
                <p>
                  As the <strong>only designer</strong>, I owned the redesign{" "}
                  <strong>end-to-end in 6 weeks</strong>: discovery, information
                  architecture, brand refresh, UI, prototyping and dev handoff. I
                  partnered closely with the Head of Marketing, who owned the
                  business goals while I owned the experience.
                </p>
              </Prose>
            </Chapter>

            {/* 02 Problem */}
            <Chapter
              id="problem"
              eyebrow="02 · The problem"
              title="The business had moved on to AI. The website hadn't."
            >
              <Prose>
                <p>
                  The old site undersold the company. Content was scattered, the
                  visuals felt dated, and{" "}
                  <strong>
                    navigation didn&apos;t guide executives to the solutions Pawa
                    most wanted to sell
                  </strong>
                  .
                </p>
                <p>
                  The brief: make Pawa IT read as a{" "}
                  <strong>forward-looking cloud and AI partner</strong>, and turn
                  visits into demo requests and event sign-ups.
                </p>
              </Prose>
              <Figure
                image={{ src: `${IMG}/homepage-before.webp`, alt: "The Pawa IT homepage before the redesign" }}
                label="Before"
                caption="Dated visuals and no clear path to the AI offerings"
              />
            </Chapter>

            {/* 03 Findings */}
            <Chapter id="findings" eyebrow="03 · What I found" title="The offerings were there. Nobody could find them.">
              <Prose>
                <p>
                  I aligned on goals and KPIs with the Head of Marketing, audited
                  the site&apos;s analytics, reviewed 6–8 cloud and AI market
                  leaders, and ran a heuristic review of our own site. Three things
                  stood out.
                </p>
              </Prose>
              <div className="flex flex-col gap-6">
                <Point title="Execs decide in seconds, and our hero wasn't helping them.">
                  Market leaders opened with one sharp value proposition and a demo
                  CTA. Ours didn&apos;t tell a busy executive what Pawa does or what
                  to do next.
                </Point>
                <Point title="Important pages were buried.">
                  Products, solutions and resources sat tangled in one menu, so
                  high-value pages were hard to find. This was the most severe
                  issue in the heuristic review.
                </Point>
                <Point title="The site broke on mobile, and gave few reasons to trust it.">
                  Layouts fell apart on small screens, and there were few
                  testimonials or case studies to reassure a buyer.
                </Point>
              </div>
              <Figure
                image={{ src: `${IMG}/stakeholders-goal-map.webp`, alt: "Goal map of business goals and KPIs" }}
                label="Goal map"
                caption="Goals, success metrics and constraints, agreed with the Head of Marketing before any pixels. The traffic target was +20%."
              />
              <Figure
                image={{ src: `${IMG}/heuristic-findings.webp`, alt: "Heuristic review findings" }}
                label="Heuristic review"
                caption="Discoverability and mobile layout were the most severe issues"
              />
            </Chapter>

            {/* Decision 1 */}
            <Chapter
              id="decision-1"
              eyebrow="Decision 1"
              title="Three clear pillars instead of one flat menu"
            >
              <Prose>
                <p>
                  Visitors, especially executives, need to answer{" "}
                  <strong>&ldquo;what do you offer?&rdquo; at a glance</strong>. A
                  flat menu made them hunt.
                </p>
                <p>
                  So I reorganised the whole site into{" "}
                  <strong>Products, Solutions and Resources</strong>, then designed a
                  mega menu that shows every product, a demo CTA and upcoming events
                  in one view.
                </p>
              </Prose>
              <BeforeAfter
                before={{ src: `${IMG}/sitemap-before.webp`, alt: "Sitemap before the redesign" }}
                after={{ src: `${IMG}/sitemap-after.webp`, alt: "Sitemap after the redesign" }}
                beforeCaption="Products, solutions and resources mixed into one list"
                afterCaption="Three pillars, each with a clear job"
              />
              <Figure
                image={{ src: `${IMG}/mega-menu-overview.webp`, alt: "Mega menu grouping all products and solutions" }}
                label="Mega menu"
                caption="Every product, solution and resource, one hover away"
              />
              <Figure
                image={{ src: `${IMG}/mega-menu-interaction.webp`, alt: "Prototype of the mega menu interaction" }}
                label="Prototype"
                caption="Motion and keyboard navigation were designed in from the start, not bolted on"
              />
            </Chapter>

            {/* Decision 2 */}
            <Chapter
              id="decision-2"
              eyebrow="Decision 2"
              title="A system marketing can use without me"
            >
              <Prose>
                <p>
                  Pawa runs frequent campaigns and events. If every new page needed
                  a designer, the site would go stale again within months.
                </p>
                <p>
                  I designed a <strong>modular bento-grid system</strong>: content
                  blocks that marketing mixes and matches for campaigns, product
                  pages and events. I shipped it with component specs, design
                  tokens and accessibility notes so engineering could build it once
                  and reuse it everywhere.
                </p>
              </Prose>
              <Gallery
                items={[
                  {
                    image: { src: `${IMG}/solutions-around-your-needs.webp`, alt: "Solutions section built from bento blocks" },
                    label: "Solutions",
                    caption: "Bento blocks group offerings by need",
                  },
                  {
                    image: { src: `${IMG}/testimonials.webp`, alt: "Testimonials section" },
                    label: "Proof",
                    caption: "The same grid carries testimonials and trust signals",
                  },
                  {
                    image: { src: `${IMG}/pricing-1.webp`, alt: "Pricing cards" },
                    label: "Pricing",
                    caption: "Service pricing cards for solutions",
                  },
                  {
                    image: { src: `${IMG}/pricing-2.webp`, alt: "Pricing cards, second variant" },
                    label: "Pricing",
                    caption: "One component, adapted per offering",
                  },
                ]}
              />
            </Chapter>

            {/* Decision 3 */}
            <Chapter
              id="decision-3"
              eyebrow="Decision 3"
              title="An identity that looks like an AI company"
            >
              <Prose>
                <p>
                  The old visuals were dated and generic, and we had{" "}
                  <strong>very few brand assets</strong> to work with. To be taken
                  seriously as an AI partner, Pawa needed{" "}
                  <strong>its own visual language</strong>.
                </p>
                <p>
                  I built an <strong>icon and technical-illustration system from
                  scratch in Figma</strong>, and a dynamic node-animation hero
                  (particles.js, rebuilt as a React component) that says
                  &ldquo;connected, intelligent&rdquo; before anyone reads a word.
                </p>
              </Prose>
              <CaseImageCarousel
                images={[
                  { src: `${IMG}/enhance-learning-collab.webp`, alt: "Custom illustrations on a learning and collaboration section" },
                  { src: `${IMG}/why-work-w-gws.webp`, alt: "Custom illustrations on a Google Workspace section" },
                  { src: `${IMG}/how-different.webp`, alt: "Custom illustrations on a differentiators section" },
                  { src: `${IMG}/bdr.webp`, alt: "Custom illustrations on a backup and disaster recovery section" },
                  { src: `${IMG}/ai-next-leap.webp`, alt: "Custom illustrations on an AI section" },
                ]}
                caption="Illustration system · one visual language across every product page"
              />
              <BeforeAfter
                before={{ src: `${IMG}/homepage-before.webp`, alt: "Homepage before the redesign" }}
                after={{ src: `${IMG}/homepage-after.webp`, alt: "Homepage after the redesign" }}
                beforeCaption="Generic and dated, with no clear next step"
                afterCaption="A bold, animated hero with one clear call to action"
              />
            </Chapter>

            {/* Tradeoff */}
            <Chapter
              id="tradeoff"
              eyebrow="04 · The tradeoff"
              title="Speed over research depth, then validated with real data"
            >
              <Prose>
                <p>
                  With six weeks and no dedicated researcher, I chose{" "}
                  <strong>fast internal validation over formal user testing</strong>,
                  and planned to lean on analytics after launch.
                </p>
                <p>
                  Before launch, I ran quick usability sessions and stakeholder
                  walkthroughs on the mega menu, the event flow and the hero
                  message. The fixes were small but sharp:{" "}
                  <strong>simpler menu labels, tighter CTA copy and shorter event
                  forms</strong>. After launch, I monitored analytics to check my
                  assumptions and lined up A/B tests.
                </p>
              </Prose>
            </Chapter>

            {/* Outcome */}
            <Chapter id="outcome" eyebrow="05 · Outcome" title="More visits, more events, a clearer story">
              <MetricRow
                items={[
                  { value: "+28%", label: "weekly visits within 2 months, beating the +20% target" },
                  { value: "4", label: "AI-focused events generated" },
                  { value: "6 wks", label: "solo, from discovery to dev-ready handoff" },
                ]}
              />
              <Prose>
                <p>
                  The relaunch also brought <strong>more demo requests and new AI
                  project kick-offs</strong>. Stakeholders and enterprise clients
                  called the new site clearer and more professional.
                </p>
              </Prose>
              <Gallery
                items={[
                  {
                    image: { src: `${IMG}/mobile-workforce.webp`, alt: "Mobile device management page" },
                    label: "Solution page",
                    caption: "Each product gets an animated, illustrated hero",
                  },
                  {
                    image: { src: `${IMG}/gws-for-business.webp`, alt: "Google Workspace for Business page" },
                    label: "Google Workspace",
                    caption: "Same system, different product",
                  },
                  {
                    image: { src: `${IMG}/about-timeline.webp`, alt: "About page with an interactive timeline" },
                    label: "About",
                    caption: "An interactive timeline tells Pawa's story",
                  },
                  {
                    image: { src: `${IMG}/404.webp`, alt: "404 page" },
                    label: "404",
                    caption: "Even getting lost leads back to the pillars",
                  },
                ]}
              />
            </Chapter>

            {/* Learnings */}
            <Chapter id="learned" eyebrow="06 · What I learned" title="What I'm taking with me">
              <Lessons
                items={[
                  {
                    title: "Positioning is an IA problem first",
                    body: "The rebrand only landed because the structure told the same story: AI and solutions first, everything else one hover away.",
                  },
                  {
                    title: "Design for whoever maintains it",
                    body: "The bento system mattered as much as any single page. It's what keeps the site fresh after I've handed it off.",
                  },
                  {
                    title: "Light validation still pays off",
                    body: "A few internal sessions changed labels, CTAs and forms. Small tests are much better than none, especially on a tight timeline.",
                  },
                ]}
              />
              <Callout title="Proud of">
                Leading a strategic redesign solo, from brand refresh to
                implementation-ready specs, with a navigation system that balances
                breadth with getting execs where they need to go fast.
              </Callout>
            </Chapter>

            <NextProject
              href="/work/bigstore"
              name="Bigstore"
              description="Redesigning e-commerce checkout, reviews and tracking"
            />
          </div>
        </section>
      </main>

      <Footer />
    </section>
  );
};

export default PawaWebsite;
