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
    en: [40, 2.1, "2026-12-31"],
    sw: [36, 1.9, "2026-12-31"],
  },
};
