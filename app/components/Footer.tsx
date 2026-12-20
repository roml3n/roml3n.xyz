import React from "react";
import { IconBrandLinkedin, IconBrandX, IconMail } from "@tabler/icons-react";
import Link from "next/link";
import { externalLinkProps } from "./externalLink";
import FooterHill from "./footer/FooterHill";

const links = [
  { label: "Email", href: "mailto:roman25lenjo@gmail.com", Icon: IconMail },
  { label: "LinkedIn", href: "https://linkedin.com/in/roml3n", Icon: IconBrandLinkedin },
  { label: "x", href: "https://x.com/roml3n", Icon: IconBrandX },
];

const Footer = () => {
  return (
    <footer
      className={
        // Full bleed out of <main>; a pale sky glow rising behind the hill.
        // The hill strip grows with the page width ((100vw + 363px) / 11.78
        // tall), so the footer grows with it: the links' band on top, then
        // the whole hill below, never the hill climbing over the links.
        "relative isolate ml-[calc(50%-50vw)] mt-12 flex w-screen flex-col items-center overflow-x-clip md:mt-16 lg:mt-20 " +
        "bg-[radial-gradient(92.96%_49.75%_at_50%_100%,#B3E2EF_0%,rgba(255,255,255,0)_79.81%)] " +
        "h-[max(223px,calc(140px_+_(100vw_+_363px)_/_11.78))] py-6 " +
        "md:h-[max(194px,calc(80px_+_(100vw_+_363px)_/_11.78))] " +
        "lg:h-[max(249px,calc(116px_+_(100vw_+_363px)_/_11.78))] lg:pb-12 lg:pt-16"
      }
    >
      <FooterHill />

      {/* Same column as the page content in <main>. */}
      <div className="relative z-10 flex w-[90%] max-w-7xl items-start justify-between md:w-[80%] md:items-center lg:items-start">
        {/* Logo */}
        <Link href="/" className="group flex h-6 w-[73px]">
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
        </Link>

        {/* Links: stacked on phones, a row from tablet up */}
        <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3">
          {links.map(({ label, href, Icon }) => (
            <Link
              key={label}
              href={href}
              {...externalLinkProps(href)}
              className="group flex items-center gap-2 font-montreal text-lg font-medium leading-[22px] text-fullgrey transition-colors duration-200 ease-out hover:text-mainblue"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DFDFDF] transition-colors duration-200 ease-out group-hover:bg-mainblue/10">
                <Icon size={20} stroke={1.5} aria-hidden="true" />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
