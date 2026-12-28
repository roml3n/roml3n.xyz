import Reveal from "@/app/components/reveal/Reveal";
import CountUp from "@/app/components/reveal/CountUp";

/*
 * A row of three or four headline numbers. The card borrows the image boxes' glow from its
 * edges, with a darker inset shadow so it stands off the page, over a light
 * fill. `fill` and `glow` recolour it; the defaults are Waya's.
 *
 * The card rises in, then each stat comes into focus in turn while its
 * number counts up.
 */

type Stat = { value: string; label: string };

const CaseStats = ({
  stats,
  fill = "#DCEBF2",
  glow = "inset 0 2px 24px 0 rgba(0,0,0,0.14), inset 0 0 74px 0 #ffffff",
  labelClassName = "text-lg leading-[1.2] text-darkgrey md:text-xl",
  valueClassName = "text-5xl leading-[1.1] text-[#1F1FE8] md:text-[56px]",
}: {
  stats: Stat[];
  fill?: string;
  /** An inset box-shadow. */
  glow?: string;
  labelClassName?: string;
  valueClassName?: string;
}) => (
  <Reveal
    as="dl"
    kind="block"
    className={`grid w-full grid-cols-1 gap-8 rounded-2xl px-6 py-10 md:rounded-3xl md:py-9 ${
      stats.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4 lg:gap-4" : "sm:grid-cols-3 sm:gap-4"
    }`}
    style={{ backgroundColor: fill, boxShadow: glow }}
  >
    {stats.map(({ value, label }, i) => (
      <Reveal key={label} index={i + 2} className="flex flex-col items-center gap-1 text-center">
        <dt className={`order-2 font-season ${labelClassName}`}>
          {label}
        </dt>
        <dd className={`order-1 font-season ${valueClassName}`}>
          <CountUp value={value} />
        </dd>
      </Reveal>
    ))}
  </Reveal>
);

export default CaseStats;
