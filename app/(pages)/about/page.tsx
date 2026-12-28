import type { Metadata } from "next";

import { AboutSection } from "@/app/AboutSection";

export const metadata: Metadata = {
  title: "About",
};

const AboutPage = () => {
  return <AboutSection />;
};

export default AboutPage;
