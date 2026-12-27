import CompanyMark from "@/app/components/CompanyMark";
import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody, { CaseTextBlock } from "@/app/(pages)/work/CaseBody";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";

/*
 * Konversations: an AI customer support tool for Pawa IT. The case study is
 * still being written, so the body is a teaser that fades into "case study
 * coming soon" (status "coming-soon").
 */

const IMG = "/images/work/konversations";

// Lilac into pale teal, with the spec's iridescent texture colour-burned over
// it and a 50% black wash, so the light title reads on top.
const HERO_BACKGROUND = "linear-gradient(180deg, #DEDDF7 0%, #C3E2E3 100%)";

const HeroTexture = () => (
  <>
    <div
      className="absolute inset-0 bg-cover bg-center mix-blend-color-burn"
      style={{ backgroundImage: `url(${IMG}/hero-texture.webp)` }}
    />
    <div className="absolute inset-0 bg-black/50" />
  </>
);

const Konversations = () => {
  return (
    <>
      <CaseHero
        title={
          <>
            Designing an AI customer support tool{" "}
            <span className="md:block">that truly understands</span>
          </>
        }
        company="Pawa IT Solutions"
        companyMark={<CompanyMark company="Pawa IT" />}
        period="Jan 2025 - Apr 2026"
        background={HERO_BACKGROUND}
        backdrop={<HeroTexture />}
        media={{
          src: `${IMG}/hero-dashboards.webp`,
          alt: "Konversations: the Insights dashboard, with conversation sources, AI prediction scores and resolution rates, behind the Inbox, where an agent works a support case with AI insights alongside",
          width: 2240,
          height: 918,
          fit: "column",
        }}
      />

      <CaseBody status="coming-soon">
        <CaseTextBlock label="Overview">
          <p>
            Customer support is incredibly fragmented. Support cases come
            through multiple platforms, be it phone, email, or a support
            ticket, and it is upon the agent to gather context, infer meaning,
            help the customer, and, on top of it all, remember and record that
            interaction. That may work, but what happens when the business
            wants to make proper meaning out of all that customer data?
          </p>
        </CaseTextBlock>

        <CaseTextBlock label="Challenge">
          <p>
            At the start of 2025, I was tasked to bring this idea to life: a
            frontier customer support tool with AI at its core to not only help
            make meaning of customer support interactions, but to also
            proactively help support agents and businesses gather context and
            answer customer queries. It had to have the business as an
            overview, with role-driven access controls and AI to surface what
            was important to the agent at a specific time. AI had to be at the
            core of its data layer, always ready, always working, always
            gathering context and data to power actionable business-level
            insights.
          </p>
        </CaseTextBlock>

        <CaseTextBlock label="Impact">
          <ul className="list-disc pl-[27px]">
            <li>An end-to-end product designed with the support agent in mind.</li>
            <li>8 POCs, with 3 customers signing on within a month of launch.</li>
          </ul>
        </CaseTextBlock>
      </CaseBody>

      <MoreProjectsSection currentHref="/work/konversations" />
    </>
  );
};

export default Konversations;
