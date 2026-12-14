import React from "react";
import { IconBrandLinkedin, IconBrandX, IconMail } from "@tabler/icons-react";
import TransitionLink from "./transitions/TransitionLink";
import FooterHill from "./footer/FooterHill";

const links = [
  { label: "Email", href: "mailto:yo@roml3n.xyz", Icon: IconMail },
  { label: "LinkedIn", href: "https://linkedin.com/in/roml3n", Icon: IconBrandLinkedin },
  { label: "x", href: "https://x.com/roml3n", Icon: IconBrandX },
];

const Footer = () => {
  return (
    <footer
      className={
        // Full bleed out of <main>; a pale sky glow rising behind the hill.
        "relative isolate ml-[calc(50%-50vw)] mt-24 flex h-[223px] w-screen flex-col items-center overflow-x-clip md:mt-32 lg:mt-40 " +
        "bg-[radial-gradient(92.96%_49.75%_at_50%_100%,#B3E2EF_0%,rgba(255,255,255,0)_79.81%)] " +
        "py-6 md:h-[194px] lg:h-[249px] lg:pb-12 lg:pt-16"
      }
    >
      <FooterHill />

      {/* Same column as the page content in <main>. */}
      <div className="relative z-10 flex w-[90%] max-w-7xl items-start justify-between md:w-[80%] md:items-center lg:items-start">
        {/* Logo */}
        <TransitionLink href="/" className="group flex h-6 w-[73px]">
          <span
            aria-hidden="true"
            className="block h-6 w-[73px] bg-fullgrey transition-colors duration-300 ease-in-out group-hover:bg-mainblue"
            style={{
              WebkitMaskImage: "url('/images/roml3n-logo.svg')",
              WebkitMaskRepeat: "no-repeat",
              WebkitMaskPosition: "center",
              WebkitMaskSize: "contain",
              maskImage: "url('/images/roml3n-logo.svg')",
              maskRepeat: "no-repeat",
              maskPosition: "center",
              maskSize: "contain",
            }}
          />
          <span className="sr-only">roml3n home</span>
        </TransitionLink>

        {/* Links: stacked on phones, a row from tablet up */}
        <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3">
          {links.map(({ label, href, Icon }) => (
            <TransitionLink
              key={label}
              href={href}
              className="group flex items-center gap-2 font-montreal text-lg font-medium leading-[22px] text-fullgrey transition-colors duration-200 ease-out hover:text-mainblue"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DFDFDF] transition-colors duration-200 ease-out group-hover:bg-mainblue/10">
                <Icon size={20} stroke={1.5} aria-hidden="true" />
              </span>
              {label}
            </TransitionLink>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
