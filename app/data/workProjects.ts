export type WorkProject = {
  title: string;
  company: string;
  date: string;
  className: string;
  coverImage: string;
  /** Looping video fill (`.webm`) — paused on frame 0 until card hover.
   *  Needs its first frame saved beside it as `<name>-poster.webp` (iPhones
   *  only show a paused video through its poster):
   *  ffmpeg -i fill.webm -frames:v 1 frame.png, then resize to 1280px wide
   *  and save as WebP (quality 75). */
  coverFill?: string;
  href: string;
  featured: boolean;
};

export const workProjects: WorkProject[] = [
  {
    title: "Repositioning Pawa IT for the AI era",
    company: "PawaIT",
    date: "08.2024",
    className: "md:row-start-2",
    coverImage: "/images/work/pawa-website-cover.webp",
    coverFill: "/images/work/fills/devin.webm",
    href: "/work/pawa-website",
    featured: true,
  },
  {
    title: "Designing U.S. banking to improve financial inclusivity for American immigrants",
    company: "Waya",
    date: "03.2023",
    className: "md:row-start-2",
    coverImage: "/images/work/waya-ssn-cover.webp",
    coverFill: "/images/work/fills/midnight.webm",
    href: "/work/waya",
    featured: true,
  },
  {
    title: "Redesigning e-commerce to boost loyalty, sales, and satisfaction",
    company: "The CB Group",
    date: "04.2023",
    className: "md:row-start-3",
    coverImage: "/images/work/bigstore-cover.webp",
    coverFill: "/images/work/fills/stripe.webm",
    href: "/work/bigstore",
    featured: true,
  },
];

const featuredCount = workProjects.filter((project) => project.featured).length;

if (process.env.NODE_ENV !== "production" && featuredCount > 4) {
  throw new Error(
    `[workProjects] At most 4 projects can have featured: true (found ${featuredCount}).`,
  );
}

export const getFeaturedWorkProjects = (): WorkProject[] =>
  workProjects.filter((project) => project.featured).slice(0, 4);
