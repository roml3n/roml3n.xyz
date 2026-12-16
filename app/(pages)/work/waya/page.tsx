import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody, { CaseTextBlock } from "@/app/(pages)/work/CaseBody";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";

/*
 * Waya: one case study for all of the mobile app work. It is a teaser for
 * now (status "coming-soon"); the copy from the two old Waya pages is in
 * docs/case-studies/waya.md, ready for the full write-up.
 */

// Stand-in for the hero texture from the Figma until it is exported: deep
// teal that darkens towards the bottom corners.
const HERO_BACKGROUND = [
  "radial-gradient(70% 60% at 0% 100%, #00405f 0%, rgba(0,64,95,0) 100%)",
  "radial-gradient(70% 60% at 100% 100%, #00505f 0%, rgba(0,80,95,0) 100%)",
  "radial-gradient(60% 50% at 50% 0%, #2c7572 0%, rgba(44,117,114,0) 100%)",
  "linear-gradient(180deg, #3b6f70 0%, #3c6469 45%, #0f5262 100%)",
].join(", ");

const WayaMark = () => (
  <span className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[linear-gradient(-31.36deg,#07B7B1_12.494%,#0BB8E2_88.796%)]">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      alt=""
      src="/images/hero/waya.svg"
      width={17}
      height={12}
      className="h-[12.472px] w-[16.913px] max-w-none"
    />
    <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0px_0.5px_2px_0px_rgba(255,255,255,0.16),inset_0px_-23px_4px_0px_rgba(0,0,0,0.13)]" />
  </span>
);

const Waya = () => {
  return (
    <>
      <CaseHero
        title="Designing U.S. banking to improve financial inclusivity for American immigrants"
        company="Waya"
        companyMark={<WayaMark />}
        period="from March 2023"
        background={HERO_BACKGROUND}
        media={{
          src: "/images/work/waya/waya-hero-phones.webp",
          alt: "Two iPhones showing the Waya app: the Move money screen and the home screen",
          width: 2000,
          height: 783,
        }}
      />

      <CaseBody status="coming-soon">
        <CaseTextBlock label="Overview">
          <p>
            For many, arriving in the U.S. means starting over. No credit
            history, established records, and often, no SSN. Traditional banks
            treat that as a hard stop. We saw it as a design problem worth
            solving.
          </p>
        </CaseTextBlock>

        <CaseTextBlock label="Challenge">
          <p>
            New Americans and immigrants face a frustrating barrier: most banks
            require an SSN to open an account. Without it, people are locked
            out of saving, investing, or even receiving payments securely.
          </p>
          <p>
            The result? Many rely on expensive alternatives with high fees and
            limited functionality. Financial exclusion becomes the default, not
            the exception.
          </p>
          <p>
            Our challenge was to rethink onboarding in a way that maintained
            compliance and security, while expanding access.
          </p>
        </CaseTextBlock>

        <CaseTextBlock label="Impact">
          <p>
            A flexible onboarding flow that accepts alternative forms of ID,
            with regulatory steps like the W-8BEN form built in without making
            them feel intimidating, and a full mobile banking experience
            around it: accounts, cards, deposits and transfers.
          </p>
          <p>
            The full story of the Waya app is on its way.
          </p>
        </CaseTextBlock>
      </CaseBody>

      <MoreProjectsSection currentHref="/work/waya" />
    </>
  );
};

export default Waya;
