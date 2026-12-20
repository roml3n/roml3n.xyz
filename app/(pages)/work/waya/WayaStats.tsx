/*
 * A row of headline numbers under the "no SSN" part. The card borrows the
 * image boxes' white glow, with a darker inset shadow so it stands off the
 * page, over a light blue fill.
 */

type Stat = { value: string; label: string };

const WayaStats = ({ stats }: { stats: Stat[] }) => (
  <dl
    className="mx-auto grid w-full max-w-[1000px] grid-cols-1 gap-8 rounded-2xl bg-[#DCEBF2] px-6 py-10 sm:grid-cols-3 sm:gap-4 md:rounded-3xl md:py-9"
    style={{
      boxShadow:
        "inset 0 2px 24px 0 rgba(0,0,0,0.14), inset 0 0 74px 0 #ffffff",
    }}
  >
    {stats.map(({ value, label }) => (
      <div key={label} className="flex flex-col items-center gap-1 text-center">
        <dt className="order-2 font-season text-lg leading-[1.2] text-darkgrey md:text-xl">
          {label}
        </dt>
        <dd className="order-1 font-season text-5xl leading-[1.1] text-[#1F1FE8] md:text-[56px]">
          {value}
        </dd>
      </div>
    ))}
  </dl>
);

export default WayaStats;
