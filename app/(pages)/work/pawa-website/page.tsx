import Image from "next/image";
import Button from "@/app/components/Button";
import CaseImageCarousel from "@/app/components/CaseImageCarousel";
import CaseSection from "@/app/(pages)/work/caseSection";
import CaseIntroSection from "@/app/(pages)/work/CaseIntroSection";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";
import InformationArchitecture from "@/app/(pages)/work/pawa-website/InformationArchitecture";
import { CaseTitle, CaseFigure, MetricRow, Lessons } from "@/app/(pages)/work/CaseBlocks";
import { IconBrandFigma } from "@tabler/icons-react";

const IMG = "/images/work/pawa-website";

const PawaWebsite = () => {
  return (
    <section className="content-start w-full min-h-[calc(100dvh-23rem)] mt-24 grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 grid-rows-auto gap-x-4 md:gap-x-6 gap-y-9 md:gap-y-16 relative justify-center self-center">
      <div className="row-span-1 col-span-4 md:col-span-8 lg:col-span-6  flex flex-col gap-1">
        <h2 className="page-heading"> Repositioning Pawa IT for the AI era </h2>
        <h2 className="page-heading-sub"> [ interface design ] </h2>
      </div>

      {/* Hero  */}
      <div className="flex flex-col col-span-4 md:col-span-8 lg:col-span-12">
        <Image
          sizes="(min-width: 1600px) 1280px, (min-width: 768px) 80vw, 90vw"
          preload
          src={`${IMG}/pawa-hero.webp`}
          alt="A laptop mockup showing the redesigned Pawa IT website"
          width={1280}
          height={720}
          className="w-full mb-4"
        />
        <div className="w-full flex justify-between">
          <h5 className="h5 font-medium opacity-40 whitespace-pre-line">
            {`Pawa IT \n [ 08.2024 ]`}
          </h5>
          <Button variant="primary" label="See live" url="https://pawait.africa/" newTab />
        </div>
      </div>

      {/* Intro: the 10-second read */}
      <CaseIntroSection
        intro={`Pawa IT had moved beyond cloud services into AI and machine learning. Its website hadn't. The messaging felt dated, navigation buried the solutions that mattered, and nothing spoke to the C-level buyers driving digital transformation.

As the only designer, I spent three months redesigning the site end-to-end, working closely with the Head of Marketing. I rebuilt the information architecture, refreshed the brand, and designed a content system that steers executives toward demos, events and core solutions.

Weekly visits grew 28% in two months, beating our 20% target.`}
        role={["Product Designer (solo)", "UX Research (solo)"]}
        timeline={["Aug – Nov 2024", "3 months"]}
        type={["Web", "B2B", "Marketing Site"]}
        tools={[{ label: "Figma", icon: IconBrandFigma }]}
        problem={{
          title: "Problem",
          description: (
            <>
              The business had{" "}
              <strong className="font-semibold">shifted to AI, but the website hadn&apos;t</strong>.
              Executives couldn&apos;t find the solutions Pawa most wanted to sell.
            </>
          ),
        }}
        solution={{
          title: "What I did",
          description: (
            <>
              Rebuilt the site around{" "}
              <strong className="font-semibold">three clear pillars and a mega menu</strong>, designed{" "}
              <strong className="font-semibold">modular bento blocks</strong> marketing can reuse,
              and refreshed the brand with a{" "}
              <strong className="font-semibold">custom illustration system</strong>.
            </>
          ),
        }}
        results={{
          title: "Results",
          description: (
            <>
              <strong className="font-semibold">+28% weekly visits</strong> in two months (target
              was +20%), <strong className="font-semibold">4 AI-focused events</strong> and more
              demo requests.
            </>
          ),
        }}
      />

      {/* 01 Problem */}
      <CaseSection
        title={
          <CaseTitle eyebrow="01 · The problem">
            The business had moved on to AI. The website hadn&apos;t.
          </CaseTitle>
        }
        description={`I'd used the Pawa IT website for years, and watched it fall behind the company. On paper, Pawa had shifted decisively toward AI. On the site, that shift was nowhere to be found.

Content was scattered, the visuals felt dated, and the navigation didn't guide executives to demos, events or the solutions the business cared about most.`}
      >
        <CaseFigure
          src={`${IMG}/homepage-before.webp`}
          alt="The Pawa IT homepage before the redesign"
          label="Before"
          caption="A cloud reseller's homepage, with AI nowhere in sight"
        />
      </CaseSection>

      {/* 02 Findings */}
      <CaseSection
        title={
          <CaseTitle eyebrow="02 · What I found">
            The offerings were there. Nobody could find them.
          </CaseTitle>
        }
        description={`I started by agreeing goals, success metrics and constraints with the Head of Marketing. Then I audited our analytics, studied 6–8 leading cloud and AI companies, and ran a heuristic review of our own site. Three findings shaped everything that followed:

→ Market leaders open with one sharp, executive-level value proposition and a clear path to a demo. We didn't.
→ High-value pages were buried under vague labels like "Our Cloud Solution Pillars". Discoverability was the most severe issue.
→ The layout broke on mobile, and there were few testimonials or case studies to earn a buyer's trust.`}
      >
        <CaseFigure
          src={`${IMG}/stakeholders-goal-map.webp`}
          alt="Goals, success metrics and constraints agreed with the Head of Marketing"
          label="Goal map"
          caption="Agreed before any pixels: reposition around AI, grow traffic 20%, and drive demos and events"
        />
        <CaseFigure
          src={`${IMG}/heuristic-findings.webp`}
          alt="Heuristic review findings with severity ratings"
          label="Heuristic review"
          caption="Discoverability and mobile layout were the most severe issues"
        />
      </CaseSection>

      {/* Decision 1 */}
      <CaseSection
        title={
          <CaseTitle eyebrow="Decision 1">Organise by what buyers want, not by marketing campaigns</CaseTitle>
        }
        description={`The old menu mixed products, solution "pillars" and campaign pages ("Get Google Workspace Today!") into four vague sections. An executive asking "what do you actually offer?" had to dig.

I reorganised the site around visitor intent: three clear pillars (Products, Solutions and Resources), with About, Support and Careers alongside. Solutions and Resources are CMS-managed, so marketing can grow them without touching the navigation.

Then I designed a mega menu that shows each pillar's full range in one view, so every offering is one hover away.`}
      >
        <div className="mt-4 flex flex-col gap-2 w-full">
          <InformationArchitecture />
          <p className="h5 text-center italic opacity-70">
            <span className="not-italic font-medium">Before → After · </span>
            Tap a section to expand it. Marketing-led labels became intent-led pillars.
          </p>
        </div>
        <CaseFigure
          src={`${IMG}/mega-menu-interaction.webp`}
          alt="Prototype of the mega menu opening on hover"
          label="Mega menu prototype"
          caption="Motion and keyboard navigation were designed in from the start, not bolted on"
          rounded
        />
      </CaseSection>

      {/* Decision 2 */}
      <CaseSection
        title={<CaseTitle eyebrow="Decision 2">Design a system marketing can use without me</CaseTitle>}
        description={`Pawa runs frequent campaigns and events. If every new page needed a designer, the site would go stale again within months.

So instead of designing pages one by one, I designed a modular bento-grid system. Marketing can mix and match its blocks for campaigns, product pages and events. I handed it off with component specs, design tokens and accessibility notes so engineering could build each block once and reuse it everywhere.`}
      >
        <CaseImageCarousel
          images={[
            { src: `${IMG}/solutions-around-your-needs.webp`, alt: "Solutions section built from bento blocks" },
            { src: `${IMG}/testimonials.webp`, alt: "Testimonials and client logos section" },
            { src: `${IMG}/pricing-1.webp`, alt: "Service pricing cards" },
            { src: `${IMG}/pricing-2.webp`, alt: "Implementation estimate pricing cards" },
          ]}
          caption="Bento blocks · the same building blocks power solutions, social proof and pricing"
        />
      </CaseSection>

      {/* Decision 3 */}
      <CaseSection
        title={<CaseTitle eyebrow="Decision 3">Build an identity that looks like an AI company</CaseTitle>}
        description={`The old visuals were dated and generic, and we had very few brand assets to work with. To be taken seriously as an AI partner, Pawa needed its own visual language.

I built an icon and technical-illustration system from scratch in Figma. I also designed a dynamic node-animation hero that reads as "connected, intelligent" before anyone reads a word.`}
      >
        <CaseImageCarousel
          images={[
            { src: `${IMG}/enhance-learning-collab.webp`, alt: "Custom illustrations on a learning and collaboration section" },
            { src: `${IMG}/why-work-w-gws.webp`, alt: "Custom illustrations on a Google Workspace section" },
            { src: `${IMG}/how-different.webp`, alt: "Custom illustrations on a differentiators section" },
            { src: `${IMG}/bdr.webp`, alt: "Custom illustrations on a backup and disaster recovery section" },
          ]}
          caption="Illustration system · one visual language across every product page"
        />
        <CaseImageCarousel
          images={[
            { src: `${IMG}/homepage-before.webp`, alt: "Homepage before the redesign" },
            { src: `${IMG}/homepage-after.webp`, alt: "Homepage after the redesign, with an animated node hero" },
          ]}
          caption="Homepage, before → after · from a generic illustration to an animated, ownable hero"
        />
      </CaseSection>

      {/* Tradeoff */}
      <CaseSection
        title={
          <CaseTitle eyebrow="03 · The tradeoff">
            Speed over research depth, then checked against real data
          </CaseTitle>
        }
        description={`As a solo designer on a fixed timeline, I chose fast internal validation over formal user testing, and planned to lean on analytics after launch.

Before launch, I ran quick usability sessions and stakeholder walkthroughs on the mega menu, the event flow and the hero message. The fixes were small but sharp: simpler menu labels, tighter CTA copy and shorter event forms. After launch, I tracked analytics against our goals and lined up A/B tests for what was still uncertain.`}
      />

      {/* Outcome */}
      <CaseSection
        title={<CaseTitle eyebrow="04 · Outcome">More visits, more events, and a clearer story</CaseTitle>}
        description="The relaunch beat its traffic target, and stakeholders and enterprise clients described the new site as clearer and more professional."
      >
        <MetricRow
          items={[
            { value: "+28%", label: "weekly visits within 2 months, against a +20% target" },
            { value: "4", label: "AI-focused events generated through the new funnel" },
            { value: "1", label: "designer, from discovery to dev-ready handoff" },
          ]}
        />
        <CaseImageCarousel
          images={[
            { src: `${IMG}/mobile-workforce.webp`, alt: "Mobile device management page" },
            { src: `${IMG}/gws-for-business.webp`, alt: "Google Workspace for Business page" },
            { src: `${IMG}/chromebooks.webp`, alt: "Google Chromebooks page" },
            { src: `${IMG}/about-timeline.webp`, alt: "About page with an interactive timeline" },
            { src: `${IMG}/404.webp`, alt: "404 page" },
          ]}
          caption="Shipped pages · each product gets its own animated, illustrated hero"
        />
      </CaseSection>

      {/* Lessons */}
      <CaseSection title={<CaseTitle eyebrow="05 · What I learned">What I&apos;m taking with me</CaseTitle>}>
        <Lessons
          items={[
            {
              title: "Positioning is an IA problem first",
              body: "The rebrand only landed because the structure told the same story: AI and solutions first, everything else one hover away.",
            },
            {
              title: "Design for whoever maintains it",
              body: "The bento system mattered as much as any single page. It's what keeps the site fresh long after handoff.",
            },
            {
              title: "Light validation still pays off",
              body: "A few internal sessions changed labels, CTAs and forms. On a tight timeline, small tests beat no tests.",
            },
          ]}
        />
      </CaseSection>

      <MoreProjectsSection currentHref="/work/pawa-website" />
    </section>
  );
};

export default PawaWebsite;
