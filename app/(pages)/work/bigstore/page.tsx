import CaseHero from "@/app/(pages)/work/CaseHero";
import CaseBody, { CaseTextBlock } from "@/app/(pages)/work/CaseBody";
import CaseGallery, { type CaseGalleryItem } from "@/app/(pages)/work/CaseGallery";
import MoreProjectsSection from "@/app/(pages)/work/MoreProjectsSection";

/*
 * Bigstore: a finished case study on the shared layout (status "end").
 */

const IMG = "/images/work/bigstore";

// Blush band from the spec, warming to Bigstore red underneath the laptop.
const HERO_BACKGROUND = "linear-gradient(180deg, #FFF0E7 0%, #FBE2EA 100%)";

// The spec's red ellipse (1286x634, 30%, blurred 106px) sitting under the
// laptop. Drawn as a soft radial gradient rather than a blur filter: same look,
// no full-size blur to paint.
const HeroGlow = () => (
  <div className="absolute left-1/2 top-[52%] h-[min(850px,70vw)] w-[min(1500px,120vw)] -translate-x-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(213,51,54,0.3)_45%,rgba(213,51,54,0)_100%)]" />
);

const CbGroupMark = () => (
  <span className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#121212]">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      alt=""
      src="/images/hero/cb-group.svg"
      width={24}
      height={12}
      className="h-[11.762px] w-[23.521px] max-w-none"
    />
    <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0px_0.5px_2px_0px_rgba(255,255,255,0.16),inset_0px_-23px_4px_0px_rgba(0,0,0,0.13)]" />
  </span>
);

const full = { width: 2596, height: 1342, span: "full" } as const;
const half = { width: 1274, height: 879, span: "half" } as const;

const GALLERY: CaseGalleryItem[] = [
  { ...full, src: `${IMG}/bigstore-img-02.webp`, alt: "The redesigned product page for an iPhone 13 mini on desktop and mobile, with specs, storage options and price up front" },
  { ...half, src: `${IMG}/bigstore-img-03.webp`, alt: "The empty cart state, with a clear way back to shopping" },
  { ...half, src: `${IMG}/bigstore-img-04.webp`, alt: "Order cards showing processing, shipped and completed states, with review and buy-again actions" },
  { ...full, src: `${IMG}/bigstore-img-05.webp`, alt: "Order tracking with a step-by-step delivery timeline, next to checkout with every payment option and fee shown up front" },
  { ...half, src: `${IMG}/bigstore-img-06.webp`, alt: "Choosing a saved shipping address during checkout" },
  { ...half, src: `${IMG}/bigstore-img-07.webp`, alt: "The no-results search state, suggesting a spelling check and a way back to shopping" },
  { ...full, src: `${IMG}/bigstore-img-08.webp`, alt: "Product reviews with a star breakdown, filters and photos from verified buyers" },
  { ...half, src: `${IMG}/bigstore-img-09.webp`, alt: "The cart drawer open over a product page, with a running subtotal" },
  { ...half, src: `${IMG}/bigstore-img-10.webp`, alt: "The cart grouped by seller, with the wishlist and order history" },
];

const BigStore = () => {
  return (
    <>
      <CaseHero
        title="Redesigning e-commerce to boost loyalty, sales, and satisfaction"
        company="The CB Group"
        companyMark={<CbGroupMark />}
        period="July 2023"
        background={HERO_BACKGROUND}
        tone="on-light"
        backdrop={<HeroGlow />}
        media={{
          src: `${IMG}/bigstore-hero.webp`,
          alt: "The redesigned Bigstore product page for an iPhone 13 mini, on a laptop",
          width: 2400,
          height: 1073,
          fit: "column",
        }}
      />

      <CaseBody status="end" media={<CaseGallery items={GALLERY} />}>
        <CaseTextBlock label="Overview">
          <p>
            Bigstore was an African marketplace focused on getting high quality
            electronics into the hands of consumers at competitive, affordable
            prices. However, shoppers were dropping off before completing
            purchases because key information was hidden, forms were confusing,
            and payment options were limited. Bigstore&apos;s digital experience
            was losing customers, and the team needed a redesign that actually
            made buying easy and enjoyable. I took on the challenge to rethink
            the platform from the ground up, balancing usability with a fresh,
            modern look that could drive engagement and sales.
          </p>
        </CaseTextBlock>

        <CaseTextBlock label="Solution">
          <p>
            I redesigned product details, reviews, checkout, and order tracking
            with clear descriptions, verified reviews, streamlined forms with
            upfront pricing, and real-time tracking to remove friction at every
            step.
          </p>
        </CaseTextBlock>
      </CaseBody>

      <MoreProjectsSection currentHref="/work/bigstore" />
    </>
  );
};

export default BigStore;
