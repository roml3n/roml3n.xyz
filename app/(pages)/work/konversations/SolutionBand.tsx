import Image from "next/image";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import { splitWords } from "@/app/components/reveal/splitWords";
import { sectionAnchor } from "@/app/components/scroll-indicator/sectionAnchor";
import { caseTitleClass } from "@/app/(pages)/work/CaseSection";
import FeatureCard from "@/app/(pages)/work/FeatureCard";

/*
 * The full-bleed navy break where the product is introduced, with its six
 * modules as cards. The backdrop is the spec's green glow colour-dodged over
 * navy, baked with a fine grain: as live CSS the blend shows rings.
 */

const ICONS = "/images/work/konversations/icon-";

const MODULES: [title: string, icon: string, text: string][] = [
  ["Insights", "insights", "Track sentiment, recurring topics, resolution and performance"],
  ["Inbox", "inbox", "Handle conversations from every channel in one place"],
  ["Conversations", "conversations", "Search the full history of customer interactions"],
  ["Kontext", "kontext", "Ask questions about your support data in plain language"],
  ["Learning", "learning", "Turn knowledge gaps into short, targeted lessons"],
  ["Workforce", "workforce", "Monitor live operations, forecast demand and build schedules"],
];

const TITLE = "The solution";

const SolutionBand = () => (
  <section
    {...sectionAnchor(TITLE, "dark")}
    className="relative left-1/2 isolate w-screen -translate-x-1/2 scroll-mt-16 rounded-[2px] bg-[#0A034A] py-12 md:py-[34px]"
  >
    <Image
      src="/images/work/konversations/bg-solution.webp"
      alt=""
      fill
      sizes="100vw"
      className="-z-10 rounded-[2px] object-fill"
    />
    <div className="mx-auto flex w-[90%] flex-col gap-4 md:w-full md:max-w-[var(--case-text)]">
      <Reveal as="h2" kind="words" index={0} className={`text-fullwhite ${caseTitleClass}`}>
        {splitWords(TITLE)}
      </Reveal>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-fullwhite/70">
          <RevealEach>
            <p>
              Konversations brings customer interactions from different channels
              into a unified workspace, where AI analyzes each conversation and
              surfaces the information teams need.
            </p>
            <p>
              Agents get the context to handle individual cases more
              effectively. Managers get the visibility to understand trends,
              identify gaps, and make better decisions.
            </p>
            <p>The product grew into six core modules:</p>
          </RevealEach>
        </div>
        <div className="grid gap-3 md:grid-flow-col md:grid-cols-2 md:grid-rows-3 md:gap-x-4">
          {MODULES.map(([title, icon, text]) => (
            <FeatureCard key={title} icon={`${ICONS}${icon}.svg`} title={title}>
              {text}
            </FeatureCard>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export default SolutionBand;
