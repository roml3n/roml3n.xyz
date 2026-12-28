import Image from "next/image";
import React from "react";
import Reveal from "@/app/components/reveal/Reveal";

/** A white card with a 48px icon, a name and a line about it. */
const FeatureCard = ({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) => (
  <Reveal kind="block" className="flex items-center gap-5 rounded-2xl bg-fullwhite p-4">
    <Image src={icon} alt="" width={48} height={48} unoptimized className="shrink-0" />
    <div className="flex min-w-0 flex-1 flex-col gap-1 font-montreal">
      <h3 className="text-lg font-medium leading-[22px] text-fullgrey">{title}</h3>
      <p className="text-base leading-[19px] text-darkgrey">{children}</p>
    </div>
  </Reveal>
);

export default FeatureCard;
