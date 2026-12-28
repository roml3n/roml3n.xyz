import type { Metadata } from "next";
import Image from "next/image";

import CompanyMark from "@/app/components/CompanyMark";
import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody, { CaseTextBlock } from "@/app/(pages)/work/CaseBody";
import CaseStats from "@/app/(pages)/work/CaseStats";
import CaseSection, { Accent } from "@/app/(pages)/work/CaseSection";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";
import { ScreenLightbox, ShotRow } from "@/app/(pages)/work/ScreenShowcase";
import Reveal from "@/app/components/reveal/Reveal";
import WayaBand from "./WayaBand";
import { ALL_BOXES, ATMS, NO_SSN, REMIT, SEND } from "./screens";

export const metadata: Metadata = {
  title: "Waya: banking for immigrants",
};

/*
 * Waya: the mobile banking app for immigrants, told in four numbered parts
 * with a blue break in the middle. Every app screen opens in the lightbox.
 */

// Deep teal that darkens towards the bottom corners, as in the Figma hero.
const HERO_BACKGROUND = [
  "radial-gradient(70% 60% at 0% 100%, #00405f 0%, rgba(0,64,95,0) 100%)",
  "radial-gradient(70% 60% at 100% 100%, #00505f 0%, rgba(0,80,95,0) 100%)",
  "radial-gradient(60% 50% at 50% 0%, #2c7572 0%, rgba(44,117,114,0) 100%)",
  "linear-gradient(180deg, #3b6f70 0%, #3c6469 45%, #0f5262 100%)",
].join(", ");

const Waya = () => {
  return (
    <>
      <CaseHero
        title="Designing U.S. banking to improve financial inclusivity for American immigrants"
        company="Waya"
        companyMark={<CompanyMark company="Waya" />}
        period="Mar 2023 - Jul 2024"
        background={HERO_BACKGROUND}
        media={{
          src: "/images/work/waya/waya-hero-phones.webp",
          alt: "Two iPhones showing the Waya app: the Move money screen and the home screen",
          width: 2000,
          height: 783,
        }}
      />

      <ScreenLightbox boxes={ALL_BOXES}>
        <CaseBody status="end">
          <div className="flex flex-col gap-12 md:gap-[72px]">
            <div className="flex flex-col gap-8 border-b border-midgrey pb-12">
              <CaseTextBlock label="Overview">
                <p>
                  For many immigrants, arriving in the U.S. means starting over:
                  no credit history, no records, and often no Social Security
                  Number. Most banks treat that as a hard stop. We treated it as
                  a design problem.
                </p>
              </CaseTextBlock>

              <CaseTextBlock label="Challenge">
                <p>
                  Most U.S. banks won’t open an account without an SSN, which
                  locks newcomers out of saving, investing, even getting paid
                  safely.
                </p>
                <p>
                  Waya set out to be a bank built for immigrants from day one,
                  not adapted for them later. I joined as a product designer. I
                  owned the core mobile app, made graphics and campaigns with
                  the marketing team, and later designed web banking for
                  immigrant-owned businesses.
                </p>
                <p>
                  Below are four parts of the app I worked on, and the decisions
                  behind them.
                </p>
              </CaseTextBlock>
            </div>

            <CaseSection
              number="01"
              title={
                <>
                  A way to <Accent>remit money</Accent>{" "}
                  <span className="md:block">to loved ones</span>
                </>
              }
              media={<ShotRow items={REMIT.map((box) => ({ box }))} />}
            >
              <p>
                Waya was built by immigrants, for immigrants, and the first
                problem was the one we all had: sending money home. Our users
                wanted to support family in Africa, and every option was slow,
                expensive or opaque.
              </p>
              <p>
                So remittance became a core way to move money in the app, with
                the exchange rate and every fee shown before you send, so
                nothing is hidden. We kept refining it with paid focus groups.
              </p>
            </CaseSection>

            <CaseSection
              number="02"
              className="md:pb-8"
              title={
                <>
                  <Accent>Withdraw money</Accent> from{" "}
                  <span className="md:block">any supported ATM</span>
                </>
              }
              media={<ShotRow items={ATMS.map((box) => ({ box }))} />}
            >
              <p>
                People paid through Waya often needed cash, and getting it out
                was a bottleneck. We joined the Allpoint™ network, so a Waya
                debit card now withdraws fee-free from any Allpoint ATM, and the
                app maps the nearest ones.
              </p>
            </CaseSection>

            <WayaBand />

            <CaseSection
              number="03"
              title={
                <>
                  Helping people access banking{" "}
                  <span className="md:block">
                    <Accent>without Social Security</Accent>
                  </span>
                </>
              }
              media={
                <div className="flex flex-col gap-8 md:gap-12">
                  <ShotRow
                    items={[
                      {
                        box: NO_SSN[0],
                        caption:
                          "Sign-up offers two paths: with an SSN, or without one.",
                      },
                      {
                        box: NO_SSN[1],
                        caption:
                          "Without an SSN, you upload a passport and a W-8BEN form instead.",
                      },
                      {
                        box: NO_SSN[2],
                        caption:
                          "Lineage Bank verifies the details, usually within 24 hours.",
                      },
                    ]}
                  />
                  <CaseStats
                    stats={[
                      { value: "7k+", label: "sign-ups without an SSN" },
                      {
                        value: "2 weeks",
                        label: "from first question to launch",
                      },
                      {
                        value: "24h",
                        label: "from upload to open account",
                      },
                    ]}
                  />
                </div>
              }
            >
              <p>
                In early 2024 we took on Waya’s biggest bet yet: could someone
                without a Social Security Number open a full bank account?
              </p>
              <p>
                We gave it a two-week sprint across research, design and
                engineering. We interviewed 10 immigrants about getting access
                to banks (and most other services), then ran workshops with
                Mastercard and Lineage Bank to find a compliant way in. We
                shipped the result inside the same two weeks.
              </p>
              <p>
                Sign-up now splits in two. People with an SSN enter it as usual.
                People without one upload their passport and a W-8BEN form
                instead. Lineage Bank’s team verifies the documents, and a valid
                application becomes a Waya account within 24 hours.
              </p>
            </CaseSection>

            <CaseSection
              number="04"
              title={
                <>
                  Other ways of{" "}
                  <span className="md:block">
                    <Accent>instantly sending money</Accent>
                  </span>
                </>
              }
              media={
                <ShotRow
                  items={[
                    {
                      box: SEND[0],
                      caption:
                        "Pick a Waya Tag after sign-up or in settings, and anyone on Waya can pay you with it.",
                    },
                    {
                      box: SEND[1],
                      caption: (
                        <>
                          Or share your QR code:{" "}
                          <span className="md:block">
                            scan it to pay, Waya-to-Waya.
                          </span>
                        </>
                      ),
                      captionAlign: "right",
                    },
                  ]}
                />
              }
            >
              <p>
                Between Waya users, we cut out account numbers entirely. You can
                pay someone by their Waya Tag, a username you pick, or by
                scanning their QR code. Nothing to mistype, and the money
                arrives instantly.
              </p>
            </CaseSection>

            <section className="flex flex-col gap-8 border-t border-midgrey pt-12">
              <Reveal as="p" className="font-montreal text-lg leading-[22px] text-darkgrey">
                What I took from Waya: I love owning something that matters this
                much to the people using it, staying close to them, and building
                it with a team that cared as much as I did.
              </Reveal>
              <figure className="relative left-1/2 flex w-[90vw] max-w-[1300px] -translate-x-1/2 flex-col gap-3 md:gap-4">
                <Reveal kind="image" className="overflow-hidden rounded-xl bg-[#E9E9EB] md:rounded-2xl">
                  <Image
                    src="/images/work/waya/team-nairobi.webp"
                    alt="Some of the Waya team at the Nairobi office"
                    width={2600}
                    height={1026}
                    sizes="(min-width: 1440px) 1300px, 90vw"
                    className="reveal-pic block h-auto w-full"
                  />
                </Reveal>
                <Reveal as="figcaption" className="px-2 font-montreal text-base leading-[20px] text-darkgrey md:text-lg md:leading-[22px]">
                  With some of the Waya team at our Nairobi office.
                </Reveal>
              </figure>
            </section>
          </div>
        </CaseBody>
      </ScreenLightbox>

      <MoreProjectsSection currentHref="/work/waya" />
    </>
  );
};

export default Waya;
