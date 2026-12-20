/*
 * A company's small square logo, as used in the case study hero chip and on
 * work cards: the logo on its brand colour, with a soft inner bevel.
 */

type MarkSpec = {
  background: string;
  src: string;
  /** The logo's drawn size inside the 28px square. */
  width: number;
  height: number;
  /** Top highlight blur; Pawa's mark is softer. */
  glow?: number;
};

const MARKS: Record<string, MarkSpec> = {
  "Pawa IT": { background: "#262261", src: "/images/hero/pawa.svg", width: 36, height: 36, glow: 4 },
  Waya: {
    background: "linear-gradient(-31.36deg,#07B7B1 12.494%,#0BB8E2 88.796%)",
    src: "/images/hero/waya.svg",
    width: 16.913,
    height: 12.472,
  },
  "The CB Group": { background: "#121212", src: "/images/hero/cb-group.svg", width: 23.521, height: 11.762 },
};

export const hasCompanyMark = (company: string) => company in MARKS;

const CompanyMark = ({ company }: { company: string }) => {
  const mark = MARKS[company];
  if (!mark) return null;

  return (
    <span
      className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg"
      style={{ background: mark.background }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        src={mark.src}
        width={Math.round(mark.width)}
        height={Math.round(mark.height)}
        className="max-w-none"
        style={{ width: mark.width, height: mark.height }}
      />
      <span
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          boxShadow: `inset 0px 0.5px ${mark.glow ?? 2}px 0px rgba(255,255,255,0.16), inset 0px -23px 4px 0px rgba(0,0,0,0.13)`,
        }}
      />
    </span>
  );
};

export default CompanyMark;
