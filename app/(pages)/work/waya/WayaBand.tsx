import Image from "next/image";
import { externalLinkProps } from "@/app/components/externalLink";
import Reveal from "@/app/components/reveal/Reveal";

/*
 * The full-bleed blue break between the case study's parts: a hand holding
 * the Waya card, the line the challenge comes down to, and a link to the app.
 * From tablet up the band's height follows the hand (which scales with the
 * column, up to 560 wide), so the card always peeks out of the top edge. On
 * wide screens everything sits as in the spec (column 1120); below that the
 * words wrap taller, so the hand steps left to keep the card clear of them.
 * On phones everything is centred: the words on top, the hand rising from
 * the bottom edge.
 *
 * When the band scrolls in, the hand rises into place from the bottom edge
 * and the line and badge come into focus. The band clips along its bottom
 * edge only, so the hand comes up out of the band while the card can still
 * peek over the top.
 */

const IMG = "/images/work/waya";
// Waya is no longer on the App Store.
const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.wayapay.neo.app";

const WayaBand = () => (
  <Reveal
    as="section"
    kind="group"
    data-section-tone="dark"
    className="relative left-1/2 w-screen -translate-x-1/2 md:mt-4 min-[1400px]:mt-12 rounded-[2px] [clip-path:inset(-100vh_-100vw_0_-100vw)]"
  >
    <Image
      src={`${IMG}/band-bg.webp`}
      alt=""
      fill
      sizes="100vw"
      className="-z-10 rounded-[2px] object-cover object-left"
    />
    {/* The stroke along the bottom edge: out of the flow, under the hand. */}
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[6px] bg-gradient-to-r from-[#76BDFF] to-[#3CC3BE]"
    />
    <div className="relative mx-auto flex w-[90%] flex-col items-center md:block md:h-[calc(min(31.73vw,465px)-12px)] md:w-[80%] md:max-w-7xl">
      <div className="flex flex-col items-center gap-6 pb-8 pt-12 text-center md:absolute md:items-start md:text-left md:left-[39.9%] md:top-1/2 md:w-[50.1%] md:-translate-y-1/2 min-[1400px]:top-[170px] min-[1400px]:translate-y-0 md:gap-10 md:p-0">
        <Reveal as="p" index={2} className="font-season text-2xl leading-[1.22] text-white lg:text-[2rem]">
          A bank account shouldn’t depend on where you were born.
        </Reveal>
        <Reveal index={4}>
          <a
            href={PLAY_STORE}
            {...externalLinkProps(PLAY_STORE)}
            className="block rounded-lg outline-none transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-transparent active:scale-[0.97]"
          >
            <Image
              src={`${IMG}/badge-google-play.png`}
              alt="Get Waya on Google Play"
              width={187}
              height={56}
              className="h-12 w-auto md:h-14"
            />
          </a>
        </Reveal>
      </div>
      <Image
        src={`${IMG}/band-hand-card.webp`}
        alt="A hand holding a Waya debit card"
        width={1068}
        height={888}
        sizes="(min-width: 768px) 40vw, 80vw"
        className="reveal-rise pointer-events-none relative w-[80%] max-w-[400px] md:absolute md:bottom-0 md:left-[calc(-1.4%-16px)] md:w-[47.7%] min-[1400px]:left-[8.2%] md:max-w-[560px]"
      />
    </div>
  </Reveal>
);

export default WayaBand;
