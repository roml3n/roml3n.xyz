import Image from "next/image";

import CompanyMark from "@/app/components/CompanyMark";
import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody, { CaseTextBlock } from "@/app/(pages)/work/CaseBody";
import CaseSection, { Accent } from "@/app/(pages)/work/CaseSection";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";
import { ScreenLightbox, ShotRow } from "@/app/(pages)/work/ScreenShowcase";
import WayaBand from "./WayaBand";
import { ALL_BOXES, ATMS, NO_SSN, REMIT, SEND } from "./screens";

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
        period="from March 2023"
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
            <div className="flex flex-col gap-8 md:pb-12">
              <CaseTextBlock label="Overview">
                <p>
                  For many, arriving in the U.S. means starting over. No credit
                  history, established records, and often, no SSN. Traditional
                  banks treat that as a hard stop. We saw it as a design problem
                  worth solving.
                </p>
              </CaseTextBlock>

              <CaseTextBlock label="Challenge">
                <p>
                  New Americans and immigrants face a frustrating barrier: most
                  banks require an SSN to open an account. Without it, people
                  are locked out of saving, investing, or even receiving
                  payments securely.
                </p>
                <p>
                  Our challenge was to rethink banking built around immigrants
                  from the get-go, not as an afterthought. I was brought in to
                  help shape the design of Waya, the neobank for immigrants. My
                  work spanned designing the core mobile experience, supporting
                  the marketing team with graphics and campaigns, and later
                  expanded to cover a web banking experience shaped for
                  immigrant-owned businesses.
                </p>
                <p>
                  This is a showcase of a few things we built, with major
                  decisions highlighted along the way.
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
                As Waya was built by immigrants, for immigrants, remittance was
                the biggest pain point we were trying to solve. People living in
                the U.S. wanted to send money to their families back home in
                Africa, with no clear or easy way to.
              </p>
              <p>
                We built remittance in the app, as a primary money transfer
                method, with currency conversion rates and transaction fees
                highlighted upfront so nothing is hidden. This proved to be an
                impactful feature, and we iterated on it using feedback from
                paid focus group sessions.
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
                Waya integrated to the Allpoint™ ecosystem, and enabled account
                holders to withdraw their money using their Waya debit cards
                from any Allpoint™-enabled ATM. This was a major bottleneck for
                people who received funds through Waya and wanted to have cash
                instead, removing that bottleneck for them.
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
                <ShotRow
                  items={[
                    {
                      box: NO_SSN[0],
                      caption: "Onboarding a new account would present two paths; one with an SSN, and one without.",
                    },
                    {
                      box: NO_SSN[1],
                      caption: "Uploading verification documents (Passport and filled W8-BEN form) for the Non-SSN flow.",
                    },
                    {
                      box: NO_SSN[2],
                      caption: "User details go through verification channels powered by Lineage Bank.",
                    },
                  ]}
                />
              }
            >
              <p>
                In the first quarter of 2024, we took on perhaps the boldest
                challenge in Waya’s history before then, by simply posing a
                question; how might we provide financial inclusivity for users
                who do not have a Social Security Number?
              </p>
              <p>
                For many, arriving in the U.S. means starting over. No credit
                history, established records, and often, no Social Security
                Number. Traditional banks treat that as a hard stop. We saw it
                as a design problem worth solving.
              </p>
              <p>
                As part of a 2-week sprint encompassing research, design, and
                engineering, we interviewed 10 people to get their perspectives
                on accessing financial (and most) services as immigrants. We
                held workshops with the MasterCard™ and Lineage Bank™ teams to
                discover how best we can include this underbanked minority
                group so that they, too, can save, spend and send money freely
                using Waya. Those workshops yielded a solid direction we went
                with, and shipped within that same 2 weeks.
              </p>
              <p>
                Users now had the option of typing in their SSN, as required by
                US law, or, if they didn’t have it, they could upload
                documentation showing their immigration status--their home
                passport, and a W8-BEN form. Our partner bank, Lineage, handled
                the verification and authentication part with their legal
                teams, and within 24 hours, upon valid registration, the user
                would get their Waya account created.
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
                        "A Waya Tag could be set up after onboarding or in settings. It could then be used as a unique identifier when sending funds.",
                    },
                    {
                      box: SEND[1],
                      caption: (
                        <>
                          An auto-generated QR code can also be used{" "}
                          <span className="md:block">to quickly send Waya to Waya payments.</span>
                        </>
                      ),
                      captionAlign: "right",
                    },
                  ]}
                />
              }
            >
              <p>
                We also added support for payments through scanning a QR code,
                or typing in the recipient’s username, dubbed Waya Tag. This
                enabled fast and secure payments, helping eliminate errors,
                especially when using a QR code.
              </p>
            </CaseSection>

            <section className="flex flex-col gap-8 md:pt-12">
              <p className="font-montreal text-lg leading-[22px] text-darkgrey">
                I came away really enjoying this type of work: owning something
                as impactful as this, staying close to the people using it, and
                the honor of working with a talented team of people who truly
                cared made the whole product wholesome.
              </p>
              <figure className="relative left-1/2 flex w-[90vw] max-w-[1300px] -translate-x-1/2 flex-col gap-3 md:gap-4">
                <Image
                  src="/images/work/waya/team-nairobi.webp"
                  alt="Some of the Waya team at the Nairobi office"
                  width={2600}
                  height={1026}
                  sizes="(min-width: 1440px) 1300px, 90vw"
                  className="h-auto w-full rounded-xl bg-[#E9E9EB] md:rounded-2xl"
                />
                <figcaption className="px-2 font-montreal text-base leading-[20px] text-darkgrey md:text-lg md:leading-[22px]">
                  With some of the Waya team at our Nairobi office.
                </figcaption>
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
