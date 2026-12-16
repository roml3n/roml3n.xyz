import React from "react";
import { IconFlag, IconLock } from "@tabler/icons-react";

/*
 * The strip that closes a case study body, so the page never just stops:
 *   coming-soon  a lock and "case study coming soon" (sits over a faded body)
 *   end          a flag and "end of case study"
 *
 * Hatching runs either side of the label on wider screens, and above and
 * below it on phones.
 */

export type CaseStatus = "coming-soon" | "end";

const copy: Record<CaseStatus, { label: string; Icon: typeof IconLock }> = {
  "coming-soon": { label: "case study coming soon", Icon: IconLock },
  end: { label: "end of case study", Icon: IconFlag },
};

const SLASHES = Array.from({ length: 26 });

// A row of short leaning strokes. `mirror` flips them from / to \ on wider
// screens; on phones both rows lean the same way, as in the spec.
const Hatching = ({ mirror = false }: { mirror?: boolean }) => (
  <span
    aria-hidden
    className={`flex h-3.5 w-full max-w-[330px] min-w-0 items-center justify-center gap-[11px] overflow-hidden md:flex-1 ${
      mirror ? "md:justify-start" : "md:justify-end"
    }`}
  >
    {SLASHES.map((_, i) => (
      <span
        key={i}
        className={`h-[15px] w-[2px] shrink-0 rounded-full bg-midgrey ${
          mirror ? "rotate-[20deg] md:-rotate-[20deg]" : "rotate-[20deg]"
        }`}
      />
    ))}
  </span>
);

const CaseStatusBar = ({
  status,
  className = "",
}: {
  status: CaseStatus;
  className?: string;
}) => {
  const { label, Icon } = copy[status];

  return (
    <div
      className={`flex w-full flex-col items-center gap-[9px] py-2 md:flex-row md:justify-center md:gap-[72px] ${className}`}
    >
      <Hatching />
      <p className="flex shrink-0 items-center gap-[5px] font-montreal text-[1.375rem] font-medium leading-[26px] text-fullgrey">
        <Icon size={24} stroke={1.75} className="text-mainblue" aria-hidden />
        {label}
      </p>
      <Hatching mirror />
    </div>
  );
};

export default CaseStatusBar;
