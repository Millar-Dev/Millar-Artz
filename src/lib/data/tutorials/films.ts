/**
 * The film of each tutorial: how many seconds it runs and how many megabytes it takes.
 * Files: public/easelbook/films/<en|sw>/<slug>.mp4 and .webp (its first picture).
 */
export const films: Record<
  string,
  Record<"en" | "sw", [seconds: number, megabytes: number]>
> = {
  "create-a-project": { en: [40, 2.1], sw: [36, 1.9] },
};
