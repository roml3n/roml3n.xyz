import Image from "next/image";
import Reveal from "@/app/components/reveal/Reveal";

/* The three pillars the navigation was rebuilt around. */

const PILLARS = [
  {
    icon: "products",
    title: "Products",
    text: "Explore Pawa IT’s AI-powered products and Google Cloud tools.",
  },
  {
    icon: "solutions",
    title: "Solutions",
    text: "Discover tailored technology solutions for business challenges.",
  },
  {
    icon: "resources",
    title: "Resources",
    text: "Insights, events, and materials to support digital transformation.",
  },
];

const PillarCards = () => (
  <ul className="grid gap-3 lg:grid-cols-3">
    {PILLARS.map(({ icon, title, text }) => (
      <Reveal
        as="li"
        kind="block"
        key={icon}
        className="flex gap-4 rounded-2xl bg-fullwhite p-4 font-montreal lg:flex-col lg:gap-8"
      >
        <Image
          src={`/images/work/pawa-website/pillar-${icon}.svg`}
          alt=""
          width={48}
          height={48}
          unoptimized
          className="size-12 shrink-0"
        />
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-medium leading-[22px] text-fullgrey">{title}</h3>
          <p className="text-base leading-[19px] text-darkgrey">{text}</p>
        </div>
      </Reveal>
    ))}
  </ul>
);

export default PillarCards;
