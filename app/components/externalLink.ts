const OWN_HOSTS = ["roml3n.xyz", "www.roml3n.xyz"];

/** An off-site web link (another domain). mailto: and tel: don't count. */
export const isExternalHref = (href: string) => {
  if (!/^(https?:)?\/\//i.test(href)) return false;
  try {
    return !OWN_HOSTS.includes(new URL(href, "https://roml3n.xyz").hostname);
  } catch {
    return false;
  }
};

/** Spread onto a link: off-site links open in a new tab, safely. */
export const externalLinkProps = (href: string) =>
  isExternalHref(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};
