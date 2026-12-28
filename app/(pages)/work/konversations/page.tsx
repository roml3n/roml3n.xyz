import type { Metadata } from "next";
import React from "react";

import CompanyMark from "@/app/components/CompanyMark";
import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody from "@/app/(pages)/work/CaseBody";
import CaseIntro from "@/app/(pages)/work/CaseIntro";
import CaseMediaRow from "@/app/(pages)/work/CaseMediaRow";
import CaseSection from "@/app/(pages)/work/CaseSection";
import CaseStats from "@/app/(pages)/work/CaseStats";
import FeatureCard from "@/app/(pages)/work/FeatureCard";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";
import { ScreenLightbox, ShotRow, TitledCaption } from "@/app/(pages)/work/ScreenShowcase";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import TextLink from "@/app/components/TextLink";
import SolutionBand from "./SolutionBand";
import {
  ALL_BOXES,
  CONCEPTS,
  IDENTITY,
  INBOX,
  INSIGHTS,
  KONTEXT,
  LAUNCH,
  LEARNING,
  LOGIN,
  LOOKUP,
  MULTISPEAK,
  STRUCTURE,
  WEBSITE,
  WORKFORCE,
} from "./screens";

export const metadata: Metadata = {
  title: "Konversations: AI customer support",
};

/*
 * Konversations: an AI customer support tool for Pawa IT, from the problem
 * through its six modules to the launch. Product screens open in the lightbox,
 * the two brand reels play from their covers, and a scroll indicator on the
 * left edge lists the parts.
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

// One half of the problem: a small title over its story.
const ProblemText = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-4 md:gap-7">
    <Reveal as="h3" className="font-season text-2xl leading-[1.22] text-fullgrey">
      {title}
    </Reveal>
    <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
      <RevealEach>{children}</RevealEach>
    </div>
  </div>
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

      <ScreenLightbox boxes={ALL_BOXES}>
        <CaseBody status="end">
          <div className="flex flex-col gap-16 md:gap-[88px]">
            <div className="flex flex-col gap-8 border-b border-midgrey pb-12">
              <CaseIntro
                facts={[
                  { label: "Role", value: "Product & Brand Designer" },
                  {
                    label: "Scope",
                    value:
                      "Information architecture, product design, brand identity, prototyping, marketing website, launch event and QA",
                  },
                  { label: "Timeline", value: "January 2025 to April 2026" },
                ]}
              >
                <p>
                  As customer conversations spread across calls, WhatsApp, email
                  and tickets, support teams struggled to keep up. Scattered
                  context and mixed languages made it harder for agents to help
                  quickly, and for managers to see what customers needed.
                </p>
                <p>
                  As the sole designer, I took Konversations from an early idea
                  to launch, shaping an AI customer support platform that brings
                  conversations together and turns them into actionable
                  insights.
                </p>
              </CaseIntro>
              <CaseStats
                fill="#CCFBF8"
                glow="inset 0 0 28px 0 #0000000f, inset 0 0 74px 0 #79b6ff"
                valueClassName="text-5xl leading-[1.23] text-mainblue md:text-[64px]"
                labelClassName="whitespace-pre-line text-xl leading-[1.22] text-fullgrey md:text-2xl"
                stats={[
                  { value: "8", label: "proof-of-concept\nengagements" },
                  { value: "3", label: "enterprise customers\nwithin first month" },
                  { value: "200+", label: "launch event\nattendees" },
                  { value: "0→1", label: "product, brand and\nlaunch experience" },
                ]}
              />
            </div>

            <CaseSection
              title="Understanding the problem firsthand"
              className="!gap-6 md:!gap-10"
              media={
                <div className="grid gap-10 lg:grid-cols-2 lg:grid-rows-[auto_auto]">
                  <ProblemText title="Customer conversations were fragmented. So was the understanding behind them.">
                    <p>
                      A customer might call, follow up on WhatsApp, and
                      eventually open a support ticket. Each interaction lived
                      in a different tool, leaving teams to piece together the
                      full story themselves.
                    </p>
                    <p>
                      Language added another layer. Across Africa, people often
                      switch languages mid-sentence, and tools built for one
                      language at a time miss what was meant.
                    </p>
                  </ProblemText>
                  <div className="flex flex-col gap-3 lg:row-start-2">
                    <FeatureCard icon={`${IMG}/icon-agents.svg`} title="For agents">
                      Switching between tools, gathering context and writing up
                      conversations by hand
                    </FeatureCard>
                    <FeatureCard icon={`${IMG}/icon-managers.svg`} title="For managers">
                      Little visibility into performance, sentiment and
                      recurring issues, so coaching often came after something
                      had already gone wrong
                    </FeatureCard>
                    <FeatureCard icon={`${IMG}/icon-business.svg`} title="For the business">
                      Valuable feedback scattered across channels, with no easy
                      way to spot the patterns
                    </FeatureCard>
                  </div>
                  <ProblemText title="We were building for a problem we experienced ourselves">
                    <p>
                      We started small, with one support team and a proof of
                      concept, to see how they really worked. We were also
                      patient zero. We used Konversations ourselves from day
                      one, so if something was annoying, we felt it first.
                    </p>
                    <p>
                      I worked with our CEO, who was the product owner, and our
                      engineers to turn all that into a product.
                    </p>
                  </ProblemText>
                  <Reveal
                    as="p"
                    kind="block"
                    className="self-start rounded-3xl bg-[#F0DFFF] px-6 py-6 text-center font-season text-2xl leading-[1.22] text-mainblue shadow-[inset_0_0_28px_0_#0000000f,inset_0_0_74px_0_#79b6ff99] md:px-8 md:text-[2rem]"
                  >
                    The opportunity was to help support teams move from managing
                    individual conversations to understanding the bigger
                    picture.
                  </Reveal>
                </div>
              }
            />

            <SolutionBand />

            <CaseSection
              title="Giving it a voice"
              media={
                <ShotRow
                  items={[
                    { box: CONCEPTS, caption: "Early concepts that didn’t make the cut" },
                    { box: IDENTITY, caption: "Final identity built around the Pulse" },
                  ]}
                />
              }
            >
              <p>
                The brand took shape between June and August 2025. The brief was
                a human-first AI platform that felt trustworthy, warm and
                approachable, without becoming robotic or overly playful.
              </p>
              <p>
                I explored two directions: a symbol combining a person and a
                speech bubble, and a simpler bubble mark. Feedback revealed that
                the bubble felt too much like SMS, the palette was too broad,
                and the typography felt too heavy. The logo also needed to work
                in black and white.
              </p>
              <p>
                So I dropped the separate symbol and put the idea inside the
                name itself. The two O’s became sound waves, which I called the
                Pulse. I imagined it as something alive, able to listen, think
                and load alongside the product.
              </p>
              <p>
                The final palette was calmer, the typography quieter, and the
                identity came together around the line “support that
                understands.”
              </p>
            </CaseSection>

            <CaseMediaRow
              section
              title="Finding the structure"
              box={STRUCTURE}
              imageWidth={728}
              gap={40}
            >
              <p>
                I spent the first week of January 2025 mapping the product.
                Explorations continued into March, shaped by testing with the
                support team and using the product ourselves.
              </p>
              <p>
                The structure kept evolving as the product grew. Insights and
                Overview began as separate pages, but I merged them to give
                managers one place to look for answers. Conversation Lookup
                became the index for everything the AI had analyzed, and roles
                and permissions defined what each person could access.
              </p>
            </CaseMediaRow>

            <CaseSection
              number="01"
              icon={`${IMG}/icon-insights.svg`}
              tag={{ label: "Insights" }}
              title={
                <>
                  Turning conversations{" "}
                  <span className="md:block">into answers</span>
                </>
              }
              media={
                <ShotRow
                  items={[
                    {
                      box: INSIGHTS[0],
                      caption:
                        "Executive Overview brings sentiment, resolution and AI predictions into one view",
                    },
                    {
                      box: INSIGHTS[1],
                      caption:
                        "Channel Performance compares quality and resolution across every channel",
                    },
                    {
                      box: INSIGHTS[2],
                      caption:
                        "Agent Performance surfaces individual conversations, resolutions, and gaps",
                    },
                  ]}
                />
              }
            >
              <p>
                Insights shows managers what is happening across their support
                operation: how customers feel, what they keep asking about, what
                gets resolved and how long it takes. It also predicts CSAT, NPS
                and the likelihood of a repeat contact.
              </p>
              <div>
                <p>
                  I organized it into three views, each answering a different
                  question:
                </p>
                <ul className="list-disc pl-[27px]">
                  <li>
                    <span className="font-medium">Executive Overview:</span> How
                    are we doing overall?
                  </li>
                  <li>
                    <span className="font-medium">Channel Performance:</span>{" "}
                    Which channels are working, and which are not?
                  </li>
                  <li>
                    <span className="font-medium">Agent Performance:</span> Who
                    is doing well, and who needs support?
                  </li>
                </ul>
              </div>
            </CaseSection>

            <CaseSection
              number="02"
              icon={`${IMG}/icon-inbox.svg`}
              tag={{ label: "Inbox" }}
              className="md:!gap-12"
              title={
                <>
                  One inbox <span className="md:block">for every channel</span>
                </>
              }
              media={
                <div className="flex flex-col gap-8 md:gap-10">
                  <ShotRow
                    items={[
                      {
                        box: INBOX[0],
                        caption: (
                          <TitledCaption title="Your day at a glance">
                            The left sidebar prioritizes the messages agents
                            need to act on: all messages, mentions and assigned
                            conversations. Counts give a quick sense of
                            workload, while channel and label filters help
                            narrow the queue.
                          </TitledCaption>
                        ),
                      },
                      {
                        box: INBOX[1],
                        caption: (
                          <TitledCaption title="Everything in context" className="max-w-[503px]">
                            I placed the main conversation actions directly
                            above the conversation. Agents can change priority
                            and status, add labels, assign conversations and
                            reply through the original channel without leaving
                            the workspace.
                          </TitledCaption>
                        ),
                      },
                    ]}
                  />
                  <ShotRow
                    items={[
                      {
                        box: INBOX[2],
                        caption: (
                          <TitledCaption title="Solving it together">
                            Support is seldom a one-person job. Rather than
                            sending colleagues links and repeating context
                            elsewhere, agents can switch between customer
                            replies and private comments, and collaborate within
                            the same thread. Every change is recorded, giving
                            the next person a clear history of what has
                            happened.
                          </TitledCaption>
                        ),
                      },
                      {
                        box: INBOX[3],
                        caption: (
                          <TitledCaption title="Connecting existing tools">
                            Contacts sync with CRMs like HubSpot, conversations
                            become Jira or Freshdesk tickets, and calls can be
                            handled or analyzed inside Konversations. We worked
                            hard to have these integrations live for the MVP, so
                            teams could keep the tools they already used.
                          </TitledCaption>
                        ),
                      },
                    ]}
                  />
                </div>
              }
            />

            <CaseSection
              number="03"
              icon={`${IMG}/icon-conversations.svg`}
              tag={{ label: "Conversations" }}
              className="md:!gap-6"
              title={
                <>
                  Finding the <span className="md:block">right conversation</span>
                </>
              }
              media={
                <CaseMediaRow box={LOOKUP} imageWidth={631} gap={48}>
                  <p>
                    As conversations accumulated across channels, finding a
                    specific issue became harder. A manager might need to locate
                    every negative billing conversation from the previous month,
                    regardless of channel.
                  </p>
                  <p>
                    Conversation Lookup brings those interactions into one
                    searchable table. Because AI has already analyzed each
                    conversation, users can search by topic and sentiment, not
                    only by sender.
                  </p>
                  <p>
                    I standardized the filter system around three rules: filters
                    should look consistent, appear only where relevant, and be
                    easy to clear. The full set lives in Conversations, while
                    Insights uses a smaller selection of date, topic and agent
                    filters.
                  </p>
                  <p>
                    This required a cleanup pass across the product, aligning
                    filters that had gradually diverged as features were added.
                  </p>
                </CaseMediaRow>
              }
            />

            <CaseSection
              number="04"
              icon={`${IMG}/icon-kontext.svg`}
              tag={{
                label: "Kontext",
                fill: "linear-gradient(110deg, #67F6D3 -3%, #3F3CE3 55%, #6879F9 101%)",
              }}
              className="md:!gap-12"
              title={
                <>
                  AI that gathers{" "}
                  <span className="md:block">
                    the <span className="text-mainblue">Kontext</span>
                  </span>
                </>
              }
              media={
                <div className="flex flex-col gap-8">
                  <ShotRow
                    items={[
                      {
                        box: KONTEXT[0],
                        caption: (
                          <TitledCaption title="In every conversation" className="md:!gap-2">
                            Agents see a summary, the main topic, keywords and
                            suggested next steps without reading the whole
                            thread. Feedback showed that a count of past
                            conversations wasn’t enough, agents needed summaries
                          </TitledCaption>
                        ),
                      },
                      {
                        box: KONTEXT[1],
                        caption: (
                          <TitledCaption title="When you need an answer" className="md:!gap-2">
                            Kontext answers questions a dashboard wasn’t
                            designed for in plain language. I built it into
                            search, too, so finding a conversation and asking a
                            question start in the same place
                          </TitledCaption>
                        ),
                      },
                    ]}
                  />
                  <CaseMediaRow title="Multispeak" box={MULTISPEAK} inset={8}>
                    <p>
                      In Africa, conversations don’t always stay in one
                      language; one may start a chat with Swahili, for example,
                      and switch to English mid-conversation, and throw in some
                      few Kikuyu words in there. To account for this and ensure
                      transcript accuracy, we trained our AI transcription and
                      translation layer to recognize language switching within a
                      conversation and understand it as a single context.
                    </p>
                    <p>
                      The result was cleaner transcripts and more useful
                      downstream summaries and insights. Multispeak also became
                      one of the product’s key selling points, and one early
                      stakeholders felt close to.
                    </p>
                  </CaseMediaRow>
                </div>
              }
            >
              <p>
                This was where the product needed to earn the idea of
                “understanding.” AI helps in two ways: it reads every
                conversation as it comes in, and it answers questions through
                Kontext, our AI assistant.
              </p>
            </CaseSection>

            <CaseSection
              number="05"
              icon={`${IMG}/icon-learning.svg`}
              tag={{ label: "Learning" }}
              title={
                <>
                  Helping agents{" "}
                  <span className="md:block">get better at the job</span>
                </>
              }
              media={
                <div className="flex flex-col gap-2 md:gap-4">
                  <ShotRow tight items={LEARNING.slice(0, 2).map((box) => ({ box }))} />
                  <ShotRow tight items={LEARNING.slice(2).map((box) => ({ box }))} />
                </div>
              }
            >
              <p>
                I designed a Learning Hub that turns conversation patterns into
                targeted coaching. AI identifies signs of uncertainty, such as
                incorrect answers, long pauses or avoidable escalations, and
                flags them as knowledge gaps, prioritized by frequency and
                severity, and generates short lessons from the company’s own
                documents.
              </p>
              <p>
                Agents work on one gap at a time, with quizzes and a leaderboard
                to keep it engaging. Managers can see patterns across the team,
                assign lessons and dismiss anything the AI got wrong.
              </p>
            </CaseSection>

            <CaseSection
              number="06"
              icon={`${IMG}/icon-workforce.svg`}
              tag={{ label: "Workforce" }}
              title={
                <>
                  Helping managers <span className="md:block">run the day</span>
                </>
              }
              media={<ShotRow items={[{ box: WORKFORCE }]} />}
            >
              <p>
                Managers need to know what is happening right now, and whether
                enough people are around to handle it. Live monitoring shows
                calls, queues and agent availability as they change.
              </p>
              <p>
                Planning ahead starts with a forecast. I reduced it to a single
                action that uses AI to predict staffing needs from past
                conversations. Managers then drag agents into a calendar, adding
                more people where demand is expected to be higher.
              </p>
            </CaseSection>

            <CaseSection
              title="Taking it to launch"
              className="md:!gap-12"
              media={
                <div className="flex flex-col gap-12">
                  <CaseMediaRow
                    title="Showing the product"
                    box={WEBSITE}
                    imageSide="left"
                    inset={70}
                  >
                    <p>
                      I designed the{" "}
                      <TextLink href="https://konversations.africa">
                        marketing website
                      </TextLink>{" "}
                      around “show, don’t tell,” using product visuals to
                      communicate the experience. I created the visual assets,
                      wrote the handoff brief and worked with stakeholders
                      through refinement.
                    </p>
                    <p>
                      I also built an{" "}
                      <TextLink href="https://konversations.figma.site">
                        end-to-end product prototype
                      </TextLink>{" "}
                      and completed a full QA pass ahead of launch.
                    </p>
                  </CaseMediaRow>
                  <CaseMediaRow
                    title="Making the first impression human"
                    box={LOGIN}
                    inset={70}
                  >
                    <p>
                      I redesigned the login page, which had felt cold. I
                      explored directions led by either a person or the product.
                      The human-led direction shipped, putting people at the
                      forefront of the experience.
                    </p>
                  </CaseMediaRow>
                  <CaseMediaRow
                    title="Building the launch experience"
                    box={LAUNCH}
                    imageSide="left"
                    inset={70}
                  >
                    <p>
                      For the launch event, I designed and built the landing
                      page in Next.js, deploying it with help from two
                      teammates. I also designed the banners, posters, invite
                      emails and merchandise, including notebooks, pens and
                      mousepads.
                    </p>
                    <p>
                      We{" "}
                      <TextLink href="https://tech-ish.com/2026/04/17/konversations-africa-ai-customer-support/">
                        launched on April 16, 2026
                      </TextLink>
                      . More than 200 people attended against a target of 50.
                      The demo resonated with the audience, and two customers
                      came directly from the event.
                    </p>
                    <p>
                      I stayed on to support monitoring after launch, and helped
                      onboard two customers who were testing the product.
                    </p>
                  </CaseMediaRow>
                </div>
              }
            />

            <CaseSection title="Looking back...">
              <p>
                The biggest thing this project taught me was how to take
                feedback, and I learned it the hard way with the brand. My
                favorite version was the third revision round. It was full of
                personality, I felt it reflected the brand voice at the time,
                and I pulled an all-nighter on a work night to finish it, then
                put together a whole presentation to show it off. It got killed
                for something more literal and less vibrant. So I took the
                feedback, kept the Pulse and reworked the rest. It still bugs me
                a little that it never shipped, but sometimes you really do have
                to <em className="font-medium">kill your darlings</em>.
              </p>
              <p>
                I’m proud of where the Pulse ended up, though, and of how the
                Inbox lets a team solve a problem together without leaving the
                conversation.
              </p>
              <p>
                I’m less proud of how much we built. We started with AI for
                contact centers and kept adding, until it covered everything
                from coaching to scheduling. I learned that it’s sometimes
                better to stop while you’re ahead.
              </p>
              <p>
                Being close to the product and its stakeholders meant feedback
                came early, but it came from a small circle. Next time, I’d test
                with more agents sooner, and ask “do people actually care about
                this?” before designing another dashboard.
              </p>
            </CaseSection>
          </div>
        </CaseBody>
      </ScreenLightbox>

      <MoreProjectsSection currentHref="/work/konversations" />
    </>
  );
};

export default Konversations;
