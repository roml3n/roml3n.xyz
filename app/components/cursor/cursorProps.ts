export const CURSOR_LABELS = [
  "view case study",
  "view showcase",
  "view overview",
  "coming soon",
  "Touch grass ;-)",
  "view screen",
] as const;

export type CursorLabel = (typeof CURSOR_LABELS)[number];

/** Shown at 104×72, so every file is a 416×288 thumbnail (under 25KB), not
 *  the full-size case study image. Make new ones the same size. */
export const companyCursorImages: Record<string, readonly string[]> = {
  "Pawa IT Solutions": [
    "/images/hero/pawa-office-hover.webp",
    "/images/hero/pawa-team-hover.webp",
  ],
  "Pawa IT": [
    "/images/hover/pawa-hero.webp",
    "/images/hover/bigstore-hero-red.webp",
  ],
  "The CB Group, Waya": ["/images/hero/waya-team-hover.webp"],
  "The CB Group": ["/images/hover/bigstore-hero-red.webp"],
  Waya: [
    "/images/hover/waya-hero.webp",
    "/images/hover/waya-business-cover.webp",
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
