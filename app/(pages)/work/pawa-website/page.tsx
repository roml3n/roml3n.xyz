import type { Metadata } from "next";
import Button from "@/app/components/Button";
import CompanyMark from "@/app/components/CompanyMark";
import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody from "@/app/(pages)/work/CaseBody";
import CaseIntro from "@/app/(pages)/work/CaseIntro";
import CaseSplitSection, { CaseText, Mark } from "@/app/(pages)/work/CaseSplitSection";
import CaseStats from "@/app/(pages)/work/CaseStats";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";
import { ScreenLightbox, ShotRow } from "@/app/(pages)/work/ScreenShowcase";
import GlowFigure from "./GlowFigure";
import PawaClosing from "./PawaClosing";
import PillarCards from "./PillarCards";
import { ILLUSTRATIONS, LIGHT_CONCEPT, MENU_PROTOTYPE, OLD_MENU } from "./screens";

export const metadata: Metadata = {
  title: "Pawa IT: website redesign",
};

/*
 * Pawa IT: the website redesign, told in five parts with sticky, highlighted
 * titles, and closed by a full-bleed blue band. The old mega menu opens in
 * the lightbox.
 */

const IMG = "/images/work/pawa-website";

const PawaWebsite = () => {
  return (
    <>
      <CaseHero
        title={
          <>
            <span className="md:block">Repositioning Pawa IT</span> for the AI era
          </>
        }
        company="Pawa IT Solutions"
        companyMark={<CompanyMark company="Pawa IT" />}
        period="Aug - Nov 2024"
        background="linear-gradient(180deg, #CFE3F2 0%, #E0EBF2 100%)"
        tone="on-light"
        action={<Button variant="primary" size="sm" label="Visit website" url="https://pawait.africa/" newTab />}
        media={{
          src: `${IMG}/pawa-hero-laptop.webp`,
          alt: "The redesigned Pawa IT homepage on a laptop",
          width: 1423,
          height: 712,
          fit: "column",
        }}
      />

      <ScreenLightbox boxes={[OLD_MENU]}>
        <CaseBody status="end" closing={<PawaClosing />}>
          <div className="flex flex-col gap-16 md:gap-[72px]">
            <div className="flex flex-col gap-10 border-b border-midgrey pb-12 md:gap-8">
              <CaseIntro
                facts={[
                  { label: "Role", value: "Product & Brand Designer" },
                  {
                    label: "Scope",
                    value:
                      "Discovery, competitive analysis, information architecture, visual design, prototyping, developer handoff, and QA.",
                  },
                  { label: "Timeline", value: "August to November 2024" },
                ]}
              >
                <p>
                  As Pawa IT evolved into an AI-first cloud partner, its website
                  struggled to keep pace. Outdated messaging and buried
                  offerings made it harder for enterprise decision-makers to
                  discover its solutions.
                </p>
                <p>
                  I led a strategic redesign to align the digital experience
                  with the company’s evolving vision.
                </p>
              </CaseIntro>
              <CaseStats
                fill="#CCFBF8"
                glow="inset 0 0 28px 0 #0000000f, inset 0 0 74px 0 #79b6ff"
                labelClassName="max-w-[8em] text-xl leading-[1.21] text-fullgrey lg:text-2xl"
                valueClassName="text-[56px] leading-[1.23] text-mainblue [&>span]:normal-nums lg:text-[64px]"
                stats={[
                  { value: "+28%", label: "weekly visits within 2 months" },
                  { value: "4", label: "AI-focused events generated" },
                  { value: "++", label: "discoverability of core offerings" },
                ]}
              />
            </div>

            <CaseSplitSection
              title={
                <>
                  Understanding <Mark>the business shift</Mark>
                </>
              }
            >
              <CaseText>
                <p>
                  I started by aligning with product and marketing leadership on
                  Pawa IT’s business priorities, AI offerings, and target
                  audiences.
                </p>
                <p>
                  Combining stakeholder interviews with a lightweight analytics
                  audit, I identified gaps in discoverability and conversion.
                </p>
                <p>
                  This informed a clear direction: make core solutions easier to
                  find and create more direct pathways to demos and events.
                </p>
              </CaseText>
              <GlowFigure
                src={`${IMG}/goal-map.webp`}
                alt="Stakeholder goals map. Goals: reposition the brand to spotlight AI, increase enterprise-level leads, support marketing campaigns. Success metrics: increased visibility around AI offerings, 20% uplift in site traffic, more demo requests and event signups. Constraints: limited brand assets, tight deadline, stakeholder bandwidth."
                width={2190}
                height={815}
                glow="inset 0 0 50px 0 #aad0ff"
                caption="Aligned business goals and KPIs with the Head of Marketing"
              />
            </CaseSplitSection>

            <CaseSplitSection
              title={
                <>
                  <Mark>Learning</Mark> from{" "}
                  <span className="max-md:block">
                    <Mark>the market</Mark>
                  </span>
                </>
              }
            >
              <CaseText>
                <p>
                  I benchmarked 8 leading cloud and AI companies, looking at how
                  they presented their offerings and guided enterprise
                  audiences.
                </p>
                <p>
                  Clear value propositions, accessible demo pathways,
                  event-driven acquisition, and scalable navigation were
                  recurring patterns.
                </p>
                <p>
                  A heuristic review of Pawa IT’s existing site revealed similar
                  opportunities across navigation, content hierarchy, and
                  conversion. Together, these findings informed the new
                  information architecture and visual direction.
                </p>
              </CaseText>
              <GlowFigure
                src={`${IMG}/findings.webp`}
                alt="Heuristic findings. Discoverability: important links buried, high severity. Content hierarchy: poorly structured content, medium severity. Mobile responsiveness: layout broke on smaller screens, high severity. Credibility signals: few testimonials and case studies, low severity."
                width={2190}
                height={815}
                glow="inset 0 0 42px 0 #aee8ff"
                caption="Heuristic findings"
              />
            </CaseSplitSection>

            <CaseSplitSection
              title={
                <>
                  Making complex offerings <Mark>easier to navigate</Mark>
                </>
              }
              media={
                <ShotRow
                  items={[
                    { box: OLD_MENU, caption: "Old mega menu concept" },
                    {
                      box: MENU_PROTOTYPE,
                      caption:
                        "Early prototype of the mega menu component showing the interaction and motion",
                    },
                  ]}
                />
              }
            >
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                  <CaseText>
                    <p>
                      The growing range of Pawa IT’s offerings made the existing
                      website difficult to navigate. Visitors often struggled to
                      find what they needed, sometimes resorting to contacting
                      the team directly for help.
                    </p>
                    <p>I restructured the navigation around three pillars:</p>
                  </CaseText>
                  <PillarCards />
                </div>
                <CaseText>
                  <p>
                    Each offering was mapped to a clear category, supported by a
                    scalable mega menu that surfaced key products, solutions,
                    and contextual CTAs, and introduced a modular bento grid
                    system that made it easier to showcase solutions across
                    landing pages and campaigns.
                  </p>
                  <p>
                    The component went through several iterations, evolving from
                    an earlier layout into a more structured experience. I
                    refined the content hierarchy, improved scannability, and
                    created clearer pathways to key offerings and actions.
                  </p>
                </CaseText>
              </div>
            </CaseSplitSection>

            <CaseSplitSection
              title={
                <>
                  Exploring a <Mark>new visual direction</Mark>
                </>
              }
              media={
                <ShotRow
                  items={[
                    {
                      box: LIGHT_CONCEPT,
                      caption: "Earlier light visual direction concept",
                      captionAlign: "center",
                    },
                  ]}
                />
              }
            >
              <CaseText>
                <p>
                  Before settling on the final direction, I explored a lighter,
                  more open visual language concept for Pawa IT, aimed at making
                  the brand feel approachable and modern while retaining its
                  enterprise credibility.
                </p>
                <p>
                  Although stakeholders ultimately favored a darker, more
                  technology-forward aesthetic, the exploration helped establish
                  the visual direction for the redesign.
                </p>
              </CaseText>
            </CaseSplitSection>

            <CaseSplitSection
              title={
                <>
                  Building <Mark>a visual language for</Mark>{" "}
                  <span className="md:block">
                    the <Mark>AI</Mark> era
                  </span>
                </>
              }
              media={
                <div className="flex flex-col gap-2 md:gap-4">
                  {[0, 2, 4, 6, 8].map((i) => (
                    <ShotRow
                      key={i}
                      tight
                      items={ILLUSTRATIONS.slice(i, i + 2).map((box) => ({ box }))}
                    />
                  ))}
                </div>
              }
            >
              <CaseText>
                <p>
                  To reflect Pawa IT’s shift toward AI, I developed a custom
                  illustration and iconography system as part of the broader
                  brand refresh.
                </p>
                <p>
                  Designed entirely in Figma, the system worked alongside the
                  bento components to create a consistent visual language for
                  communicating technical concepts across the website and wider
                  brand touchpoints.
                </p>
              </CaseText>
            </CaseSplitSection>
          </div>
        </CaseBody>
      </ScreenLightbox>

      <MoreProjectsSection currentHref="/work/pawa-website" />
    </>
  );
};

export default PawaWebsite;
