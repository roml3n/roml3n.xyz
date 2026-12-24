import React from "react";
import Reveal from "@/app/components/reveal/Reveal";

/*
 * Opens a case study: the facts (role, scope, timeline) beside a large serif
 * summary. The summary's colour runs from sky blue at its top left, through
 * violet, to the page's grey, in one sweep across all its paragraphs.
 *
 * The summary reveals as one piece: words that move on their own would each
 * fall out of the clipped gradient.
 */

type Fact = { label: string; value: React.ReactNode };

const CaseIntro = ({ facts, children }: { facts: Fact[]; children: React.ReactNode }) => (
  <div className="grid gap-10 md:grid-cols-[350fr_730fr] md:gap-x-[clamp(1.5rem,2.8vw,2.5rem)]">
    <dl className="order-2 flex flex-col gap-6 font-montreal text-lg leading-[22px] md:order-1 md:gap-8">
      {facts.map(({ label, value }) => (
        <Reveal key={label} className="flex flex-col gap-1">
          <dt className="font-medium text-fullgrey">{label}</dt>
          <dd className="text-darkgrey">{value}</dd>
        </Reveal>
      ))}
    </dl>
    <Reveal className="order-1 md:order-2">
      <div className="case-intro-text flex flex-col gap-[1lh] font-season text-2xl leading-[1.22] md:text-[clamp(1.5rem,2.23vw,2rem)]">
        {children}
      </div>
    </Reveal>
  </div>
);

export default CaseIntro;
