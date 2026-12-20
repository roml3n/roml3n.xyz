/** case-study: the story behind the work, with the decisions along the way.
 *  showcase: a tour of the finished product, mostly images. */
export type WorkFormat = "case-study" | "showcase";

export type WorkProject = {
  title: string;
  company: string;
  date: string;
  coverImage: string;
  /** Looping video fill (`.webm`) — paused on frame 0 until card hover.
   *  Needs its first frame saved beside it as `<name>-poster.webp` (iPhones
   *  only show a paused video through its poster):
   *  ffmpeg -i fill.webm -frames:v 1 frame.png, then resize to 1280px wide
   *  and save as WebP (quality 75). */
  coverFill?: string;
  href: string;
  /** Defaults to "case-study". Sets the card's cursor label. */
  format?: WorkFormat;
  /** The page is only a teaser for now. The card says so, and every list
   *  puts it after the finished work, so nobody clicks into a dead end first. */
  comingSoon?: boolean;
  featured: boolean;
};

const projects: WorkProject[] = [
  {
    title: "Repositioning Pawa IT for the AI era",
    company: "Pawa IT",
    date: "08.2024",
    coverImage: "/images/work/pawa-website-cover.webp",
    coverFill: "/images/work/fills/devin.webm",
    href: "/work/pawa-website",
    featured: true,
  },
  {
    title: "Designing U.S. banking to improve financial inclusivity for American immigrants",
    company: "Waya",
    date: "03.2023",
    coverImage: "/images/work/waya-ssn-cover.webp",
    coverFill: "/images/work/fills/midnight.webm",
    href: "/work/waya",
    featured: true,
  },
  {
    title: "Redesigning e-commerce to boost loyalty, sales, and satisfaction",
    company: "The CB Group",
    date: "04.2023",
    coverImage: "/images/work/bigstore-cover.webp",
    coverFill: "/images/work/fills/stripe.webm",
    href: "/work/bigstore",
    format: "showcase",
    featured: true,
  },
  {
    title: "Designing an AI customer support tool that truly understands",
    company: "Pawa IT",
    date: "01.2025",
    coverImage: "/images/work/konversations-cover.webp",
    coverFill: "/images/work/fills/blue-sky.webm",
    href: "/work/konversations",
    comingSoon: true,
    featured: true,
  },
];

/** Every project, finished work first and coming-soon work last, each group
 *  in the order written above (the sort is stable). */
export const workProjects: WorkProject[] = [...projects].sort(
  (a, b) => Number(Boolean(a.comingSoon)) - Number(Boolean(b.comingSoon)),
);

const featuredCount = workProjects.filter((project) => project.featured).length;

if (process.env.NODE_ENV !== "production" && featuredCount > 4) {
  throw new Error(
    `[workProjects] At most 4 projects can have featured: true (found ${featuredCount}).`,
  );
}

export const getFeaturedWorkProjects = (): WorkProject[] =>
  workProjects.filter((project) => project.featured).slice(0, 4);
