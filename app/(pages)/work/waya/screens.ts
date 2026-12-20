import type { ScreenBoxData, Screen } from "../ScreenShowcase";

/*
 * The Waya app screens, placed as in the Figma frames ("Waya - desktop").
 * Positions and sizes are in the frame's pixels; ScreenBox scales them.
 */

const IMG = "/images/work/waya";

const SOFT: Screen["shadow"] = [8, 24, 44, "#00000014"];
const LIFT: Screen["shadow"] = [0, 8, 32, "#0000000f"];
const LOW: Screen["shadow"] = [0, 8, 24, "#00000014"];

// Most screens are exported at 428 x 926.
const screen = (name: string, alt: string, at: Omit<Screen, "src" | "alt" | "width" | "height">, size: [number, number] = [428, 926]): Screen => ({
  src: `${IMG}/screen-${name}.webp`,
  alt,
  width: size[0],
  height: size[1],
  ...at,
});

const WHITE_GLOW: ScreenBoxData["vignette"] = [[0, 0, 74, "#ffffff"]];
const EDGE_AND_GLOW: ScreenBoxData["vignette"] = [
  [0, 0, 28, "#0000000f"],
  [0, 0, 74, "#ffffff"],
];
const ATM: ScreenBoxData["vignette"] = [
  [0, 0, 36, "#00000014"],
  [0, 0, 74, "#ffffff80"],
];

const TRANSFER_AMOUNT = "International money transfer: entering the amount to send in USD, with the fee, the amount converted, the exchange rate and what the receiver gets in KES";

export const REMIT: ScreenBoxData[] = [
  {
    id: "remit-flow",
    background: `${IMG}/bg-remit-flow.webp`,
    width: 927,
    height: 528,
    vignette: WHITE_GLOW,
    screens: [
      screen("transfer-amount", TRANSFER_AMOUNT, { x: 30, y: 43, w: 205, h: 444, radius: 24, shadow: SOFT }),
      screen("receive-method", "Choosing how the money is received: bank deposit, mobile money or cash pickup, each with its transfer fee", { x: 251, y: 43, w: 205, h: 444, radius: 24, shadow: SOFT }),
      screen("choose-receiver", "Choosing who to send to: add a new receiver, or pick a saved one", { x: 472, y: 43, w: 205, h: 444, radius: 24, shadow: SOFT }),
      screen("review-transfer", "Reviewing the transfer before sending: the amount, both accounts, the receiver's details and a breakdown of fees and exchange rate", { x: 693, y: 27, w: 205, h: 475, radius: 24, shadow: SOFT }, [428, 990]),
    ],
  },
  {
    id: "remit-detail",
    background: `${IMG}/bg-remit-detail.webp`,
    width: 357,
    height: 528,
    vignette: [
      [0, 2, 31, "#00000029"],
      [0, 69, 74, "#ffffffe6"],
    ],
    screens: [
      screen("transfer-amount", TRANSFER_AMOUNT, { x: 27, y: 55, w: 302, h: 652, radius: 44, shadow: SOFT }),
    ],
  },
];

export const ATMS: ScreenBoxData[] = [
  {
    id: "atm-a",
    background: `${IMG}/bg-atm-a.webp`,
    width: 642,
    height: 528,
    vignette: ATM,
    screens: [
      screen("cash-withdrawal", "Visit a cash withdrawal location: Waya uses the Allpoint network for fee-free withdrawals at any Allpoint ATM", { x: 36, y: 36, w: 273, h: 591, radius: 44, shadow: LIFT }),
      screen("atm-map", "A map of nearby ATMs, with the closest one's distance, address and directions", { x: 329, y: -104, w: 273, h: 591, radius: 44, shadow: LIFT }),
    ],
  },
  {
    id: "atm-b",
    background: `${IMG}/bg-atm-b.webp`,
    width: 642,
    height: 528,
    vignette: ATM,
    screens: [
      screen("atm-search", "Searching ATM locations by place or current location", { x: 36, y: 20, w: 272, h: 589, radius: 36, shadow: LIFT }),
      screen("atm-filters", "Filtering ATMs by withdrawal limit, 24-hour opening and mobile cash-in or cash-out", { x: 327, y: 100, w: 272, h: 589, radius: 36, shadow: LIFT }),
    ],
  },
];

export const NO_SSN: ScreenBoxData[] = [
  {
    id: "ssn-paths",
    background: `${IMG}/bg-ssn-paths.webp`,
    width: 477,
    height: 528,
    vignette: EDGE_AND_GLOW,
    screens: [
      screen("ssn-entry", "Completing the profile: two paths, one with a Social Security Number and one without", { x: 17, y: 122, w: 217, h: 443, radius: 24, shadow: LOW, position: "bottom" }, [856, 1852]),
      screen("ssn-documents", "Without an SSN: uploading a passport and filling in the W-8 form instead", { x: 245, y: -25, w: 217, h: 443, radius: 24, shadow: LOW, position: "bottom" }, [856, 1852]),
    ],
  },
  {
    id: "ssn-documents",
    background: `${IMG}/bg-ssn-documents.webp`,
    width: 477,
    height: 528,
    vignette: EDGE_AND_GLOW,
    screens: [
      screen("passport-scan", "Scanning a passport with the camera, or uploading a PDF", { x: 22, y: -5, w: 214, h: 463, radius: [0, 32], shadow: LOW }),
      screen("w8ben-form", "The W-8BEN form, filled in and ready to submit", { x: 246, y: 78, w: 214, h: 463, radius: [32, 0], shadow: LOW }),
    ],
  },
  {
    id: "ssn-verify",
    background: `${IMG}/bg-ssn-verify.webp`,
    width: 314,
    height: 528,
    vignette: EDGE_AND_GLOW,
    screens: [
      screen("account-review", "Welcome to Waya: the account is being reviewed while the details are verified", { x: 48, y: 28, w: 218, h: 471, radius: 32, shadow: [0, 8, 32, "#00000047"] }, [739, 1600]),
    ],
  },
];

export const SEND: ScreenBoxData[] = [
  {
    id: "waya-tag",
    background: `${IMG}/bg-waya-tag.webp`,
    width: 492,
    height: 490,
    vignette: [[0, 0, 64, "#ffffff"]],
    screens: [
      screen("waya-tag", "Setting up a Waya tag, a unique username friends can use to find and pay you", { x: 41.89, y: 41.39, w: 197.641, h: 427.605, radius: 29.554, shadow: LOW }),
      screen("waya-transfer", "A Waya to Waya transfer, sent to a Waya tag", { x: 252.46, y: 22, w: 197.641, h: 427.605, radius: 29.554, shadow: LOW }),
    ],
  },
  {
    id: "qr-pay",
    background: `${IMG}/bg-qr-pay.webp`,
    width: 792,
    height: 490,
    vignette: WHITE_GLOW,
    screens: [
      screen("home", "The Waya home screen: balance, add funds, transfer money and recent transactions", { x: 88.95, y: 48.16, w: 194.978, h: 421.844, radius: 29.156, shadow: LOW }),
      screen("qr-code", "A personal Waya QR code that others scan to pay you", { x: 298.51, y: 33.58, w: 194.978, h: 421.844, radius: 29.156, shadow: LOW }),
      screen("qr-scan", "Scanning someone's QR code to pay them", { x: 508.07, y: 19, w: 194.978, h: 421.844, radius: 29.156, shadow: LOW }),
    ],
  },
];

export const ALL_BOXES = [...REMIT, ...ATMS, ...NO_SSN, ...SEND];
