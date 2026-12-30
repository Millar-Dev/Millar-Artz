import type { Bi } from "@/lib/data/guides";

/**
 * The Easelbook tutorials (/easelbook/learn/...). One file per tutorial, so
 * words can be corrected without touching a page. Rules:
 *  - it must work with pictures switched off: the words carry it;
 *  - button names are the ones in the app, in that language, in “quotes”;
 *  - one to three pictures, for screens that are hard to find or read.
 * Pictures: public/easelbook/tutorials/<en|sw>/<shot>.webp, 780 × 1688;
 * the small ones on the cards stand in its folder s, 360 wide.
 */
export type TutorialGroup = "start" | "create" | "money" | "clients";

export type TutorialStep = {
  title: Bi;
  body: Bi;
  /** File name without language or extension. */
  shot?: string;
  /** What the picture shows, for people who can't see it. */
  alt?: Bi;
  /** A button under the words, to a part of the download page. */
  link?: { label: Bi; to: string };
};

/** What the hub and the download page need: small, loaded with the page. */
export type TutorialCard = {
  slug: string;
  group: TutorialGroup;
  /** The small picture on its card, and how many percent of its top to skip. */
  cover: [shot: string, skip: number];
  minutes: number;
  title: Bi;
  /** What you will have at the end, one short sentence. */
  goal: Bi;
  /** Part of Easelbook Pro once the launch offer is over. */
  pro?: boolean;
};

/** The rest, loaded only with its own page. */
export type TutorialBody = {
  updated: string;
  keywords: Bi;
  /** What to have ready, if anything. */
  before?: Bi;
  steps: TutorialStep[];
  /** What you should see now. */
  result: Bi;
  tip?: Bi;
  trouble: { q: Bi; a: Bi }[];
  /** The page of the app it is about, e.g. "/projects". */
  open: string;
  /** Together one path through all of them; the last one has none. */
  next?: string;
};
