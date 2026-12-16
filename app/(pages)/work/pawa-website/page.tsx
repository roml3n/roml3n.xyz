import Image from "next/image";
import Button from "@/app/components/Button";
import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody, { CaseChapter } from "@/app/(pages)/work/CaseBody";
import CaseGallery, { type CaseGalleryItem } from "@/app/(pages)/work/CaseGallery";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";
import InformationArchitecture from "@/app/(pages)/work/pawa-website/InformationArchitecture";

/*
 * Pawa IT: a finished case study on the shared layout (status "end"), told in
 * chapters because there is more of it than Bigstore's single overview.
 */

const IMG = "/images/work/pawa-website";

// Cool grey into the pale teal of the original mockup's backdrop, with a
// cloud-blue glow under the laptop.
const HERO_BACKGROUND = "linear-gradient(180deg, #F1F4F6 0%, #D7E7EE 100%)";

const HeroGlow = () => (
  <div className="absolute left-1/2 top-[52%] h-[min(850px,70vw)] w-[min(1500px,120vw)] -translate-x-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(37,99,235,0.22)_45%,rgba(37,99,235,0)_100%)]" />
);

const PawaMark = () => (
  <span className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#262261]">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img alt="" src="/images/hero/pawa.svg" width={36} height={36} className="size-9 max-w-none" />
    <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0px_0.5px_4px_0px_rgba(255,255,255,0.16),inset_0px_-23px_4px_0px_rgba(0,0,0,0.13)]" />
  </span>
);

const page = { width: 1194, span: "half" } as const;

const FINDINGS: CaseGalleryItem[] = [
  { src: `${IMG}/stakeholders-goal-map.webp`, alt: "Goals, success metrics and constraints agreed with the Head of Marketing: reposition around AI, grow traffic 20%, and drive demos and events", width: 1290, height: 480, span: "full" },
  { src: `${IMG}/heuristic-findings.webp`, alt: "Heuristic review findings with severity ratings; discoverability and the mobile layout were the most severe", width: 1290, height: 480, span: "full" },
];

const SYSTEM: CaseGalleryItem[] = [
  { ...page, src: `${IMG}/solutions-around-your-needs.webp`, alt: "A solutions section built from bento blocks", height: 769 },
  { ...page, src: `${IMG}/testimonials.webp`, alt: "Client logos and testimonials built from the same blocks", height: 982 },
  { ...page, src: `${IMG}/pricing-1.webp`, alt: "Service pricing cards", height: 784 },
  { ...page, src: `${IMG}/pricing-2.webp`, alt: "Implementation estimate pricing cards", height: 762 },
];

const IDENTITY: CaseGalleryItem[] = [
  { ...page, src: `${IMG}/homepage-before.webp`, alt: "The homepage before: a cloud reseller's page with a generic illustration and AI nowhere in sight", height: 764 },
  { ...page, src: `${IMG}/homepage-after.webp`, alt: "The homepage after, with the animated node hero", height: 778 },
  { ...page, src: `${IMG}/enhance-learning-collab.webp`, alt: "Custom illustrations on a learning and collaboration section", height: 979 },
  { ...page, src: `${IMG}/how-different.webp`, alt: "Custom illustrations on a differentiators section", height: 756 },
  { ...page, src: `${IMG}/why-work-w-gws.webp`, alt: "Custom illustrations on a Google Workspace section", height: 849 },
  { ...page, src: `${IMG}/bdr.webp`, alt: "Custom illustrations on a backup and disaster recovery section", height: 725 },
];

const SHIPPED: CaseGalleryItem[] = [
  { ...page, src: `${IMG}/mobile-workforce.webp`, alt: "The mobile device management page", height: 825 },
  { ...page, src: `${IMG}/gws-for-business.webp`, alt: "The Google Workspace for Business page", height: 790 },
  { ...page, src: `${IMG}/chromebooks.webp`, alt: "The Google Chromebooks page", height: 924 },
  { ...page, src: `${IMG}/about-timeline.webp`, alt: "The About page with an interactive timeline", height: 710 },
];

const PawaWebsite = () => {
  return (
    <>
      <CaseHero
        title={
          <>
            <span className="md:block">Repositioning Pawa IT</span> for the AI era
          </>
        }
        company="PawaIT"
        companyMark={<PawaMark />}
        period="August 2024"
        background={HERO_BACKGROUND}
        tone="on-light"
        backdrop={<HeroGlow />}
        action={<Button variant="primary" size="sm" label="See live" url="https://pawait.africa/" newTab />}
        media={{
          src: `${IMG}/pawa-hero-laptop.webp`,
          alt: "The redesigned Pawa IT homepage on a laptop",
          width: 1423,
          height: 712,
          fit: "column",
        }}
      />

      <CaseBody status="end">
        <CaseChapter
          label="Overview"
          text={
            <>
              <p>
                Pawa IT had moved beyond cloud services into AI and machine
                learning. Its website hadn&apos;t. The messaging felt dated,
                navigation buried the solutions that mattered, and nothing spoke
                to the C-level buyers driving digital transformation.
              </p>
              <p>
                As the only designer, I spent three months redesigning the site
                end to end with the Head of Marketing. I rebuilt the information
                architecture, refreshed the brand, and designed a content system
                that steers executives toward demos, events and core solutions.
                Weekly visits grew 28% in two months, beating our 20% target.
              </p>
            </>
          }
        />

        <CaseChapter
          label="What I found"
          text={
            <>
              <p>
                I agreed goals, success metrics and constraints with the Head of
                Marketing, audited our analytics, studied six to eight leading
                cloud and AI companies, and ran a heuristic review of our own
                site.
              </p>
              <p>
                Market leaders opened with one sharp, executive-level value
                proposition and a clear path to a demo; we didn&apos;t.
                High-value pages were buried under vague labels like &ldquo;Our
                Cloud Solution Pillars&rdquo;, the layout broke on mobile, and
                there were few testimonials or case studies to earn a
                buyer&apos;s trust.
              </p>
            </>
          }
        >
          <CaseGallery items={FINDINGS} />
        </CaseChapter>

        <CaseChapter
          label="Organised by what buyers want"
          text={
            <>
              <p>
                The old menu mixed products, solution &ldquo;pillars&rdquo; and
                campaign pages into four vague sections. I reorganised the site
                around visitor intent: Products, Solutions and Resources, with
                About, Support and Careers alongside. Solutions and Resources
                are CMS-managed, so marketing can grow them without touching the
                navigation.
              </p>
              <p>
                A mega menu then shows each pillar&apos;s full range in one view,
                so every offering is one hover away. Tap a section below to
                compare the before and after.
              </p>
            </>
          }
        >
          <InformationArchitecture />
          <Image
            src={`${IMG}/mega-menu-interaction.webp`}
            alt="Prototype of the mega menu opening on hover, with keyboard navigation designed in"
            width={800}
            height={372}
            unoptimized
            sizes="(min-width: 768px) 80vw, 90vw"
            className="h-auto w-full rounded-xl bg-[#E9E9EB] md:rounded-2xl"
          />
        </CaseChapter>

        <CaseChapter
          label="A system marketing can run alone"
          text={
            <p>
              Pawa runs frequent campaigns and events; if every new page needed
              a designer, the site would go stale within months. So I designed
              a modular bento-grid system that marketing can mix and match for
              campaigns, product pages and events, and handed it off with
              component specs, tokens and accessibility notes so engineering
              could build each block once.
            </p>
          }
        >
          <CaseGallery items={SYSTEM} />
        </CaseChapter>

        <CaseChapter
          label="An identity that looks like an AI company"
          text={
            <p>
              The old visuals were dated and generic, with very few brand assets
              to work with. I built an icon and technical-illustration system
              from scratch, and a node-animation hero that reads as connected
              and intelligent before anyone reads a word.
            </p>
          }
        >
          <CaseGallery items={IDENTITY} />
        </CaseChapter>

        <CaseChapter
          label="Outcome"
          text={
            <>
              <p>
                Weekly visits grew 28% within two months against a 20% target,
                and the new funnel generated four AI-focused events.
                Stakeholders and enterprise clients described the site as
                clearer and more professional.
              </p>
              <p>
                As a solo designer on a fixed timeline, I traded research depth
                for speed: quick usability sessions and stakeholder walkthroughs
                before launch, which simplified menu labels, tightened CTA copy
                and shortened event forms, then analytics and A/B tests after.
              </p>
            </>
          }
        >
          <CaseGallery items={SHIPPED} />
        </CaseChapter>

        <CaseChapter
          label="What I learned"
          text={
            <p>
              Positioning is an information architecture problem first: the
              rebrand only landed because the structure told the same story.
              Design for whoever maintains it, because the bento system is what
              keeps the site fresh after handoff. And on a tight timeline, a few
              light tests beat none.
            </p>
          }
        />
      </CaseBody>

      <MoreProjectsSection currentHref="/work/pawa-website" />
    </>
  );
};

export default PawaWebsite;
