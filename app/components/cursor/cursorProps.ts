export const CURSOR_LABELS = [
  "view case study",
  "view showcase",
  "view overview",
  "coming soon",
  "Touch grass ;-)",
  "view screen",
] as const;

export type CursorLabel = (typeof CURSOR_LABELS)[number];

export const companyCursorImages: Record<string, readonly string[]> = {
  "Value Chain Factory": ["/images/hero/value-chain-factory.png"],
  "Pawa IT Solutions": [
    "/images/work/pawa-website/pawa-hero.webp",
    "/images/work/bigstore/bigstore-hero-red.webp",
  ],
  "Pawa IT": [
    "/images/work/pawa-website/pawa-hero.webp",
    "/images/work/bigstore/bigstore-hero-red.webp",
  ],
  "The CB Group, Waya": [
    "/images/work/waya/waya-hero.webp",
    "/images/work/bigstore/bigstore-hero-red.webp",
  ],
  "The CB Group": ["/images/work/bigstore/bigstore-hero-red.webp"],
  Waya: [
    "/images/work/waya/waya-hero.webp",
    "/images/work/waya-business-cover.webp",
  ],
};

export const cursorCompanyProps = (company: string) => {
  const images = companyCursorImages[company] ?? [];

  return {
    "data-cursor": "company",
    "data-cursor-images": images.join(","),
  };
};

export const cursorLabelProps = (label: CursorLabel) => {
  return {
    "data-cursor": "label",
    "data-cursor-label": label,
  };
};

export const cursorTextProps = () => {
  return {
    "data-cursor": "text",
  };
};

export const cursorNativeProps = () => {
  return {
    "data-cursor": "native",
  };
};
