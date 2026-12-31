/**
 * The film of each tutorial: how many seconds it runs, how many megabytes it takes
 * and the day it was first shown.
 * Files: public/easelbook/films/<en|sw>/<slug>.mp4 and .webp (its first picture).
 */
export const films: Record<
  string,
  Record<"en" | "sw", [seconds: number, megabytes: number, since: string]>
> = {
  "create-a-project": {
    en: [39, 2.0, "2026-12-31"],
    sw: [35, 2.0, "2026-12-31"],
  },
  "expenses-and-reports": {
    en: [49, 2.0, "2026-12-31"],
    sw: [47, 2.0, "2026-12-31"],
  },
  "find-ideas-with-spark": {
    en: [42, 1.7, "2026-12-31"],
    sw: [39, 1.7, "2026-12-31"],
  },
  "keep-your-clients": {
    en: [49, 1.9, "2026-12-31"],
    sw: [46, 1.9, "2026-12-31"],
  },
  "price-your-work": {
    en: [62, 1.8, "2026-12-31"],
    sw: [61, 1.8, "2026-12-31"],
  },
  "publish-your-portfolio": {
    en: [64, 2.2, "2026-12-31"],
    sw: [64, 2.3, "2026-12-31"],
  },
  "record-a-payment": {
    en: [42, 1.4, "2026-12-31"],
    sw: [39, 1.3, "2026-12-31"],
  },
  "run-a-mural": { en: [64, 2.3, "2026-12-31"], sw: [62, 2.4, "2026-12-31"] },
  "send-an-invoice": {
    en: [44, 1.5, "2026-12-31"],
    sw: [41, 1.4, "2026-12-31"],
  },
  "send-finished-files": {
    en: [52, 2.1, "2026-12-31"],
    sw: [47, 2.1, "2026-12-31"],
  },
  "set-up-your-studio": {
    en: [58, 2.5, "2026-12-31"],
    sw: [58, 2.6, "2026-12-31"],
  },
  "share-progress-with-a-client": {
    en: [55, 2.2, "2026-12-31"],
    sw: [50, 2.2, "2026-12-31"],
  },
  "work-offline-and-back-up": {
    en: [52, 2.3, "2026-12-31"],
    sw: [49, 2.3, "2026-12-31"],
  },
  "write-and-search-your-journal": {
    en: [42, 1.6, "2026-12-31"],
    sw: [40, 1.7, "2026-12-31"],
  },
};
