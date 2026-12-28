import React from "react";
import Image from "next/image";
import { IconThumbUp } from "@tabler/icons-react";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import { sectionAnchor } from "@/app/components/scroll-indicator/sectionAnchor";
import CaseStatusBar from "@/app/(pages)/work/CaseStatusBar";
import MetalShimmer from "@/app/(pages)/work/MetalShimmer";

/*
 * The full-bleed blue ending: how the design was built, what I took from it,
 * and "the end".
 *
 * The blue is Figma's stack of fills: a pale diagonal gradient, a teal glow
 * from the bottom left and a faint grain, all burnt down by a dark teal. The
 * blending is isolated so it never reaches the page behind. On hover the whole
 * band catches the light like a metal card.
 */

// The glow's tilted ellipse, as in the spec (CSS radial gradients can't tilt).
const GLOW = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 657' preserveAspectRatio='none'><defs><radialGradient id='g' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(46.65 -80.662 137.72 97.114 37 806.62)'><stop stop-color='#2193b2' stop-opacity='.9'/><stop offset='1' stop-color='#007393' stop-opacity='0'/></radialGradient></defs><rect width='1440' height='657' fill='url(#g)'/></svg>",
)}")`;

const Part = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section {...sectionAnchor(title, "dark")} className="flex min-w-0 scroll-mt-24 flex-col gap-6">
    <Reveal as="h2" className="font-season text-[1.75rem] leading-[1.22] text-fullwhite md:text-[2rem]">
      {title}
    </Reveal>
    {/* Full strength while the band is lit, to stay readable over the glint. */}
    <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-almostwhite opacity-80 transition-opacity duration-500 ease-out [@media(hover:hover)]:group-hover:opacity-100">
      <RevealEach>{children}</RevealEach>
    </div>
  </section>
);

const PawaClosing = () => (
  <div data-section-tone="dark" className="group relative isolate left-1/2 w-screen -translate-x-1/2 overflow-hidden rounded-[2px] bg-[#0000a0]">
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 isolate">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `${GLOW}, linear-gradient(152.51deg, #cbd4e2 26.641%, #acd2eb 55.728%)`,
          backgroundSize: "100% 100%",
        }}
      />
      <Image
        src="/images/work/pawa-website/closing-texture.webp"
        alt=""
        fill
        // As it is: compressing it again would smooth the grain away. Figma's
        // 10% opacity is already in the file.
        unoptimized
        className="object-cover mix-blend-luminosity"
      />
      <div className="absolute inset-0 bg-[#003948] mix-blend-color-burn" />
    </div>
    <MetalShimmer />

    <div className="mx-auto flex w-[90%] flex-col gap-12 pb-6 pt-14 md:w-[var(--case-text)] md:pb-4 md:pt-16">
      <div className="grid gap-12 md:grid-cols-2 md:gap-[clamp(2rem,4.4vw,4rem)]">
        <Part title="From design to implementation">
          <p>
            With the designs approved, I worked with the lead developer to bring
            the experience to life in WordPress, the organization’s established
            web platform.
          </p>
          <p>
            I had advocated for Next.js, citing its performance, image
            optimization, and flexibility. However, existing infrastructure and
            operational considerations ultimately favored WordPress.
          </p>
          <p>
            I supported the development process through design system setup,
            implementation reviews, and QA, while collaborating with the
            Marketing Associate on SEO and content setup.
          </p>
          <p>
            The experience taught me to balance design and technical ambitions
            with the realities of implementation.
          </p>
        </Part>
        <div className="md:pt-40">
          <Part title="Reflection">
            <p>
              As my first major project at Pawa IT, this was an opportunity to
              work across product experience, brand, and business strategy.
            </p>
            <p>
              It taught me to balance design ambition with organizational
              realities, understanding how existing systems, team capabilities,
              and operational priorities shape implementation decisions.
            </p>
            <p>
              More importantly, it reinforced how a website can serve as a
              strategic business tool, shaping brand perception while helping
              prospective customers discover and engage with the right solutions.
            </p>
            <p>
              I’m proud to have contributed to this chapter of Pawa IT’s
              evolution.
            </p>
          </Part>
        </div>
      </div>
      <CaseStatusBar status="end" tone="on-dark" Icon={IconThumbUp} />
    </div>
  </div>
);

export default PawaClosing;
