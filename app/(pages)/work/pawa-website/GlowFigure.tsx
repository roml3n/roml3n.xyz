import Image from "next/image";
import Reveal from "@/app/components/reveal/Reveal";

/*
 * A finding from the research (a table exported from Figma) in the text
 * column, with a coloured glow in from its edges and a centred caption.
 */

const GlowFigure = ({
  src,
  alt,
  width,
  height,
  glow,
  caption,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** An inset box-shadow, drawn over the image. */
  glow: string;
  caption: string;
}) => (
  <figure className="flex flex-col gap-1">
    <Reveal kind="image" className="relative overflow-hidden rounded-xl md:rounded-2xl">
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(min-width: 1440px) 730px, (min-width: 768px) 52vw, 90vw"
        className="reveal-pic block h-auto w-full"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ boxShadow: glow }}
      />
    </Reveal>
    <Reveal
      as="figcaption"
      className="text-center font-montreal text-base italic leading-[19px] text-darkgrey"
    >
      {caption}
    </Reveal>
  </figure>
);

export default GlowFigure;
