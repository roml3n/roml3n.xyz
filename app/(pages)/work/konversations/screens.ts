import type { Screen, ScreenBoxData } from "@/app/(pages)/work/ScreenShowcase";

/*
 * Every picture in the Konversations case study, placed as in its Figma frame.
 * Screens named "view screen" there open in the lightbox; the rest are static.
 */

const IMG = "/images/work/konversations";
const NONE: Screen["shadow"] = [0, 0, 0, "#0000"];
const LIFTED: Screen["shadow"] = [0, 20, 40, "#00000040"];
const CARD: Screen["shadow"] = [-6, 8, 54, "#00000029"];

type Place = Pick<Screen, "x" | "y" | "w" | "h"> & Partial<Screen>;

/** Part of a composition: no lightbox. */
const still = (src: string, alt: string, place: Place, size: [number, number] = [1440, 880]): Screen => ({
  src: `${IMG}/${src}.webp`,
  alt,
  width: size[0],
  height: size[1],
  radius: 0,
  shadow: NONE,
  interactive: false,
  sizes: "(min-width: 1440px) 800px, 80vw",
  ...place,
});

/** Opens in the lightbox. */
const view = (src: string, alt: string, place: Place, size: [number, number] = [1440, 880]): Screen => ({
  ...still(src, alt, place, size),
  interactive: true,
  openRadius: 12,
  openSizes: "(min-width: 768px) 82vw, 90vw",
});

const GLOW: ScreenBoxData["vignette"] = [[0, 0, 74, "#ffffff"]];
const SOFT_GLOW: ScreenBoxData["vignette"] = [[0, 0, 24, "#ffffff1a"]];

/* ---- Giving it a voice: two reels, each with its cover first ---- */

const reel = (
  id: string,
  button: NonNullable<ScreenBoxData["reel"]>,
  slot: Pick<Screen, "x" | "y" | "w" | "h">,
  images: [src: string, alt: string, size?: [number, number]][],
): ScreenBoxData => ({
  id,
  fill: "#0d0d0e",
  width: 642,
  height: 361.125,
  vignette: [[0, 0, 28, "#0000000f"]],
  reel: button,
  screens: images.map(([src, alt, size = [1920, 1080]]) => ({
    ...view(src, alt, { ...slot, radius: 4 }, size),
    openRadius: 8,
  })),
});

export const CONCEPTS = reel("concepts", { label: "View concepts" }, { x: 29, y: 17, w: 584, h: 328 }, [
  ["concept-13", "A board of the bold early direction: the sound wave mark in bright gradients, with playful type"],
  ["concept-1", "An “Ask Konvrsations” prompt over a portrait of a support agent"],
  ["concept-2", "The tagline “From chat to clarity”"],
  ["concept-3", "The first logo, a person and speech bubble in one symbol, on a blue gradient"],
  ["concept-4", "The first logo on six backgrounds"],
  ["concept-5", "How the sound wave replaces the O in the wordmark"],
  ["concept-6", "Three states of the sound wave mark in black"],
  ["concept-7", "The broad palette: black, coral red, butterscotch, aquamarine and royal blue"],
  ["concept-8", "Gradients made from the broad palette"],
  ["concept-9", "The sound wave and the speech bubble side by side in different gradients"],
  ["concept-10", "The heavy wordmark on a grainy red and yellow gradient"],
  ["concept-11", "“Make sense of your customer interactions” in oversized type on green"],
  ["concept-12", "Two people laughing in conversation, washed in a warm gradient"],
]);

export const IDENTITY = reel("identity", { label: "Meet the Pulse", offset: 1500 }, { x: 33, y: 19, w: 576, h: 324 }, [
  ["identity-9", "A board of the final identity: the Pulse, the wordmark, green and blue colours, icons and posters"],
  ["identity-1", "The Pulse mark in white on a green texture"],
  ["identity-2", "The final palette of greens and blues"],
  ["identity-3", "The Konversations wordmark with sound waves for its two O’s"],
  ["identity-4", "“The best business decision you don’t have to make” on green"],
  ["identity-5", "“The operating system for customer support” beside a smiling support agent"],
  ["identity-6", "Three posters, one reading “Make your customers feel heard”"],
  ["identity-7", "“Give your inbox a brain” repeated across a green banner"],
  ["identity-8", "“Make your customers feel heard” over a woman against a blue sky"],
]);

/* ---- Finding the structure: four rounds, flipping in place ---- */

const STRUCTURE_SLOT = { x: 56, y: 25.87, w: 617, h: 438, radius: 7 };

export const STRUCTURE: ScreenBoxData = {
  id: "structure",
  background: `${IMG}/bg-structure.webp`,
  width: 728,
  height: 490,
  vignette: GLOW,
  motion: "flip",
  screens: [
    still("structure-4", "Insights as it shipped, with Executive Overview, Channel Performance and Agent Performance as tabs", STRUCTURE_SLOT, [1440, 1024]),
    still("structure-1", "The first version: a call center dashboard with topics down the side", STRUCTURE_SLOT, [1440, 1024]),
    still("structure-2", "The second version, with a dark sidebar and separate cards", STRUCTURE_SLOT, [1440, 1024]),
    still("structure-3", "The third version, with Insights and Overview merged", STRUCTURE_SLOT, [1440, 1024]),
  ],
};

/* ---- 01 Insights ---- */

const insights = (id: string, screen: Screen): ScreenBoxData => ({
  id,
  background: `${IMG}/bg-insights.webp`,
  width: 422.67,
  height: 490,
  vignette: [[0, 0, 64, "#ffffff"]],
  screens: [{ ...screen, radius: 16, sizes: "(min-width: 1440px) 400px, (min-width: 768px) 28vw, 86vw" }],
});

export const INSIGHTS = [
  insights("insights-executive", view("insights-executive", "Executive Overview: conversation sources, AI predictions, resolution, sentiment and top agents", { x: 11, y: 39.88, w: 400, h: 525 }, [1600, 2099])),
  insights("insights-channels", view("insights-channels", "Channel Performance: quality, resolution and sentiment compared across channels", { x: 11.33, y: 39.87, w: 400, h: 405.3 }, [1600, 1620])),
  insights("insights-agents", view("insights-agents", "Agent Performance: one agent’s scores, trends and recent conversations", { x: 11.67, y: 39.88, w: 400, h: 511 }, [980, 1253])),
];

/* ---- 02 Inbox ---- */

export const INBOX: ScreenBoxData[] = [
  {
    id: "inbox-overview",
    background: `${IMG}/bg-narrow.webp`,
    width: 471.8,
    height: 490,
    vignette: [[-2, 2, 60, "#00000026"], ...GLOW],
    screens: [
      still("inbox-overview", "The Inbox sidebar: messages, mentions and assigned conversations with counts, then channels and labels", { x: -62, y: 29.88, w: 848, h: 518, radius: 18, sizes: "(min-width: 1440px) 850px, (min-width: 768px) 60vw, 160vw" }),
    ],
  },
  {
    id: "inbox-context",
    background: `${IMG}/bg-wide.webp`,
    width: 802.2,
    height: 490,
    vignette: [[2, -2, 60, "#00000026"], ...GLOW],
    screens: [
      still("inbox-conversation", "A conversation with its status menu open: Inbox, To-do, In Progress, Done and Closed", { x: 268.23, y: 41.88, w: 402, h: 652, radius: 8, shadow: LIFTED }, [697, 1132]),
      still("inbox-priority", "The priority menu: High, Medium and Low", { x: 78.25, y: 65.88, w: 278, h: 151 }, [710, 386]),
      still("inbox-new-label", "Creating a new label with a name and colour", { x: 78.25, y: 200.88, w: 265, h: 249 }, [710, 666]),
    ],
  },
  {
    id: "inbox-together",
    background: `${IMG}/bg-square.webp`,
    width: 637,
    height: 490,
    vignette: GLOW,
    screens: [
      still("inbox-add-agents", "Adding agents to a conversation, above a thread that logs every change", { x: 129, y: 25.88, w: 379, h: 698, radius: 8, shadow: LIFTED }, [870, 1600]),
    ],
  },
  {
    id: "inbox-tools",
    background: `${IMG}/bg-square.webp`,
    width: 637,
    height: 490,
    vignette: GLOW,
    screens: [
      view("inbox-integrations", "The integrations page, connecting apps such as WhatsApp, Gmail, Jira, HubSpot and Salesforce", { x: -292, y: 82.88, w: 770, h: 471 }, [2000, 1222]),
      still("inbox-log-crm", "Logging a conversation to a contact in the CRM", { x: 361, y: 11.88, w: 263, h: 489 }, [938, 1744]),
    ],
  },
];

/* ---- 03 Conversations ---- */

export const LOOKUP: ScreenBoxData = {
  id: "lookup",
  background: `${IMG}/bg-video.webp`,
  width: 631,
  height: 354.94,
  vignette: GLOW,
  screens: [
    view("lookup-table", "Conversation Lookup: a searchable, filterable table of every conversation", { x: 29, y: 26.88, w: 574, h: 351, radius: 7 }),
  ],
};

/* ---- 04 Kontext ---- */

export const KONTEXT: ScreenBoxData[] = [
  {
    id: "kontext-conversation",
    background: `${IMG}/bg-video.webp`,
    width: 641,
    height: 360.56,
    vignette: GLOW,
    screens: [
      still("kontext-summary-page", "A conversation’s AI summary, with its main topic, keywords and next steps", { x: -137, y: 36.94, w: 560, h: 342, radius: 7 }),
      still("kontext-summary", "The conversation’s AI scores for sentiment, CSAT, NPS and repeat contact", { x: 435, y: 98.94, w: 190, h: 332, radius: 4 }, [780, 1358]),
    ],
  },
  {
    id: "kontext-answer",
    background: `${IMG}/bg-video.webp`,
    width: 641,
    height: 360.56,
    vignette: GLOW,
    screens: [
      still("kontext-search", "Asking a question from the search bar", { x: -108, y: 30.94, w: 708, h: 433, radius: 7 }),
      view("kontext-chat", "Kontext answering a question with a written summary and a chart of conversation volume", { x: 436, y: 12.94, w: 192, h: 334, radius: 8 }, [974, 1696]),
    ],
  },
];

export const MULTISPEAK: ScreenBoxData = {
  id: "multispeak",
  background: `${IMG}/bg-video.webp`,
  width: 736,
  height: 414,
  vignette: GLOW,
  screens: [
    view("multispeak-transcript", "A call transcript that moves between English and Swahili, with the Swahili detected and a Translate link", { x: 236, y: 14.38, w: 280, h: 502, radius: 8 }, [978, 1754]),
    still("multispeak-note-you", "An internal note asking for the status of the issue", { x: 443, y: 295.38, w: 261, h: 28 }, [822, 88]),
    still("multispeak-note-team", "A teammate’s internal reply with a status update", { x: 28, y: 349.38, w: 248, h: 43 }, [822, 144]),
  ],
};

/* ---- 05 Learning ---- */

const learning = (id: string, screens: Screen[], background = "bg-learning"): ScreenBoxData => ({
  id,
  background: `${IMG}/${background}.webp`,
  width: 632,
  height: 412.66,
  vignette: SOFT_GLOW,
  screens,
});

export const LEARNING = [
  learning("learning-dashboard", [
    still("learning-dashboard", "An agent’s Learning dashboard: lessons completed, average score and top knowledge gaps", { x: 16, y: 22.38, w: 600, h: 367 }),
  ], "bg-classroom"),
  learning("learning-lesson", [
    still("learning-lesson", "A short lesson on intellectual property", { x: -117.7, y: 49.61, w: 705.7, h: 431.26, radius: 8, fade: 101 }, [1600, 978]),
    still("learning-lesson-complete", "Lesson complete: 25 XP in 12:23", { x: 437.74, y: 235.91, w: 201.13, h: 150.65, radius: 12, shadow: CARD, border: "1px solid #0000000d" }, [620, 464]),
    still("learning-gaps", "A notice that knowledge gaps were detected, with a link to learning paths", { x: 25.22, y: 23.99, w: 381.13, h: 95.87, radius: 13, shadow: CARD, border: "1px solid #caac4166" }, [970, 244]),
  ]),
  learning("learning-knowledge", [
    still("learning-knowledge-base", "The Knowledge Base the lessons are made from", { x: -71.7, y: 49.95, w: 705.7, h: 431.26, radius: 8 }, [1600, 978]),
    still("learning-document", "A document’s details, with its AI summary and usage", { x: 471.88, y: 5.64, w: 146.25, h: 406.94 }, [470, 1308]),
  ]),
  learning("learning-quiz", [
    still("learning-quiz", "A quiz question about intellectual property", { x: -116.91, y: 49.41, w: 689.19, h: 421.17, radius: 8, fade: 101 }, [1600, 978]),
    still("learning-passed", "You passed: 90 XP, a score of 87% in 19:38", { x: 346.94, y: 23.87, w: 276.65, h: 150.65, radius: 12, shadow: CARD, border: "1px solid #0000000d" }, [840, 457]),
  ]),
];

/* ---- 06 Workforce ---- */

export const WORKFORCE: ScreenBoxData = {
  id: "workforce",
  background: `${IMG}/bg-workforce.webp`,
  width: 1300,
  height: 811,
  vignette: [],
  screens: [
    still("workforce-forecast", "Scheduling: a week’s calendar of shifts, with agents to drag in from the side", { x: 48, y: 36, w: 1204, h: 735.78, radius: 12, fade: 133, sizes: "(min-width: 1440px) 1204px, 84vw" }, [2600, 1589]),
  ],
};

/* ---- Taking it to launch ---- */

const launch = (id: string, screens: Screen[], motion?: ScreenBoxData["motion"]): ScreenBoxData => ({
  id,
  background: `${IMG}/bg-video.webp`,
  width: 736,
  height: 414,
  vignette: GLOW,
  motion,
  screens,
});

export const WEBSITE = launch("website", [
  still("website-hero", "The marketing website’s homepage: “Make Your Customers Feel Heard”", { x: 30, y: 41.06, w: 360, h: 373, radius: [8, 0] }, [1080, 1119]),
  still("website-features", "Further down the website: features for customer experience teams and managers", { x: 405, y: 0, w: 300, h: 414 }, [1080, 1490]),
]);

export const LOGIN = launch("login", [
  view("login-product", "The product-led login page, with a fan of Konversations dashboards", { x: 50, y: 45.06, w: 456, h: 324, radius: 9, shadow: [-1, 0, 28, "#00000026"] }, [1440, 1024]),
  view("login-human", "The human-led login page that shipped, with a smiling support agent", { x: 262, y: 57.06, w: 423, h: 301, radius: 9, shadow: [-17, 0, 52, "#00000026"] }, [1440, 1024]),
], "stack");

const SQUARE = { x: 179, y: 18.06, w: 378, h: 378 };
const NOTEBOOKS = { x: 26, y: 80.06, w: 684, h: 256 };

export const LAUNCH = launch("launch", [
  still("launch-11", "The launch banner: the Pulse rising over a green horizon", { x: 48, y: 27.06, w: 640, h: 360 }, [1280, 720]),
  still("launch-1", "The Konversations LinkedIn page: “Give your inbox a brain”", { x: 103, y: 66.06, w: 531, h: 281 }, [1280, 678]),
  still("launch-2", "The event banner: introducing Konversations, Apr 16, 2026", { x: 50, y: 48.06, w: 636, h: 318 }, [1280, 640]),
  still("launch-3", "An event poster: “Make your customers feel heard”", SQUARE, [1080, 1080]),
  still("launch-4", "An event poster: “Make every conversation count”", SQUARE, [1080, 1080]),
  still("launch-5", "An event poster of a woman on the phone against the sky", SQUARE, [1080, 1080]),
  still("launch-6", "A slide with a QR code to request a demo", { x: 62, y: 35.06, w: 612, h: 344 }, [1280, 720]),
  still("launch-7", "Two roll-up banners", { x: 201, y: 23.06, w: 334, h: 368 }, [1280, 1407]),
  still("launch-8", "Branded notebooks and a pen, with a blue geometric cover", NOTEBOOKS, [1600, 599]),
  still("launch-9", "Branded notebooks and a pen, with a looping blue cover", NOTEBOOKS, [1600, 599]),
  still("launch-10", "Branded notebooks and a pen, with a photo cover", NOTEBOOKS, [1600, 599]),
], "flip");

export const ALL_BOXES = [
  CONCEPTS,
  IDENTITY,
  ...INSIGHTS,
  ...INBOX,
  LOOKUP,
  ...KONTEXT,
  MULTISPEAK,
  LOGIN,
];
