import { Link } from "@tanstack/react-router";
import {
  firstTutorials,
  tutorialBySlug,
  type TutorialCard,
  type TutorialGroup,
} from "@/lib/data/tutorials";
import { films } from "@/lib/data/tutorials/films";
import { useLang, useT } from "@/lib/i18n";

export const ink = "bg-[#0d0d12] text-[#e9e6f5] [overflow-wrap:anywhere]";
export const sectionTitle = "font-display text-3xl text-white md:text-5xl";
export const action =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#af93fb] px-6 py-3 text-center font-semibold text-[#140e20] hover:bg-[#c4b1fc]";
/** Every picture exists 780 and 480 wide; the browser takes what it needs. */
export const sizesOf = (src: string, sizes: string) => ({
  src,
  srcSet: `${src.replace(".webp", "-480.webp")} 480w, ${src} 780w`,
  sizes,
});
export const quietLink =
  "inline-flex min-h-11 items-center font-semibold text-[#c9b6ff] hover:underline";
export const phone =
  "block w-full max-w-[240px] rounded-[2rem] border-[6px] border-[#272631] bg-black shadow-xl";
/** Each group has its own colour: the ground behind its pictures and its small text. */
export const tint: Record<TutorialGroup, { ground: string; text: string }> = {
  start: {
    ground: "bg-[linear-gradient(150deg,#5b46a8,#2b2350)]",
    text: "text-[#c9b6ff]",
  },
  create: {
    ground: "bg-[linear-gradient(150deg,#b4552f,#4a2219)]",
    text: "text-[#ffb795]",
  },
  money: {
    ground: "bg-[linear-gradient(150deg,#1f7a5a,#133a2e)]",
    text: "text-[#86dcb8]",
  },
  clients: {
    ground: "bg-[linear-gradient(150deg,#2f68a8,#182f50)]",
    text: "text-[#9fcbfa]",
  },
};
export function LessonCard({
  card,
  number,
}: {
  card: TutorialCard;
  number?: number;
}) {
  const lang = useLang(),
    t = useT();
  const [shot, skip] = card.cover,
    { ground, text } = tint[card.group];
  return (
    <Link
      preload={false}
      to="/easelbook/learn/$slug"
      params={{ slug: card.slug }}
      className="group grid h-full grid-cols-[1fr_6.5rem] overflow-hidden rounded-3xl bg-[#191921] transition-colors hover:bg-[#22212d] focus-visible:outline-2 focus-visible:outline-[#af93fb] sm:flex sm:flex-col"
    >
      <span
        aria-hidden
        className={`${ground} order-last flex min-h-36 justify-center overflow-hidden px-3 pt-4 sm:order-first sm:h-52 sm:px-0 sm:pt-6`}
      >
        <span className="relative h-full w-full overflow-hidden rounded-t-xl border-[3px] border-b-0 border-[#0d0d12] bg-[#0d0d12] shadow-2xl motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-y-1 sm:w-48 sm:rounded-t-[1.4rem] sm:border-[5px] sm:border-b-0">
          <img
            src={`/easelbook/tutorials/${lang}/s/${shot}.webp`}
            alt=""
            width={360}
            height={779}
            loading="lazy"
            decoding="async"
            className="absolute left-0 top-0 h-auto w-[175%] max-w-none sm:w-full"
            style={{ transform: `translateY(-${skip}%)` }}
          />
        </span>
      </span>
      <span className="flex flex-col gap-2 p-5 sm:p-6">
        <span className={`flex flex-wrap items-center gap-2.5 text-sm ${text}`}>
          {number && <strong className="text-lg tabular-nums">{number}</strong>}
          {card.minutes} {t("min")}
          {films[card.slug] && (
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden>
                <path d="M6 4v16l14-8z" fill="currentColor" />
              </svg>
              {t("Video")}
            </span>
          )}
          {card.pro && (
            <strong className="rounded-full bg-[#41335e] px-2.5 py-0.5 text-white">
              Pro
            </strong>
          )}
        </span>
        <strong className="text-lg leading-snug text-white sm:text-xl">
          {card.title[lang]}
        </strong>
        <span className="leading-relaxed text-[#c7c5d4]">
          {card.goal[lang]}
        </span>
      </span>
    </Link>
  );
}
export function FirstLessons() {
  return (
    <ol className="my-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {firstTutorials.map((slug, i) => (
        <li key={slug}>
          <LessonCard card={tutorialBySlug(slug)!} number={i + 1} />
        </li>
      ))}
    </ol>
  );
}
/** The same four as one short row of steps, for the page that shows every card below. */
export function FirstSteps() {
  const lang = useLang();
  return (
    <ol className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {firstTutorials.map((slug, i) => {
        const card = tutorialBySlug(slug)!;
        return (
          <li key={slug}>
            <Link
              preload={false}
              to="/easelbook/learn/$slug"
              params={{ slug }}
              className="flex h-full min-h-14 items-center gap-3 rounded-2xl bg-[#241f38] px-4 py-3 font-semibold leading-snug text-white transition-colors hover:bg-[#322a50]"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#af93fb] font-bold tabular-nums text-[#140e20]">
                {i + 1}
              </span>
              {card.title[lang]}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
