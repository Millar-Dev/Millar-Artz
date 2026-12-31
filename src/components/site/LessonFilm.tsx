import { useEffect, useRef, useState } from "react";
import { films } from "@/lib/data/tutorials/films";
import { useLang, useT } from "@/lib/i18n";

export const filmFile = (lang: string, slug: string, kind: "mp4" | "webp") =>
  `/easelbook/films/${lang}/${slug}.${kind}`;
export const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The tutorial as a short film. Nothing but its picture is fetched until someone plays it. */
export function LessonFilm({ slug, title }: { slug: string; title: string }) {
  const lang = useLang(),
    t = useT(),
    film = useRef<HTMLVideoElement>(null);
  const [begun, setBegun] = useState(false);
  const [failed, setFailed] = useState(false);
  // The browser's own controls take over from the button, and so does the keyboard.
  useEffect(() => {
    if (begun) film.current?.focus();
  }, [begun]);
  const known = films[slug]?.[lang];
  if (!known) return null;
  const [seconds, size] = known;
  const lost = () => {
    setBegun(false);
    setFailed(true);
  };
  function play() {
    const video = film.current;
    if (!video) return;
    setFailed(false);
    setBegun(true);
    // Its address comes only now: a browser may fetch what it is only told not to.
    video.src = filmFile(lang, slug, "mp4");
    video.play().catch((e: Error) => {
      if (e.name !== "AbortError") lost(); // paused or left at once: nothing is wrong
    });
  }
  return (
    <section
      aria-label={t("Watch it")}
      className="print-hide mb-12 mt-10 grid items-center gap-7 rounded-3xl bg-[linear-gradient(150deg,#352a5f,#191525)] p-5 sm:grid-cols-[17rem_1fr] sm:gap-10 sm:p-8"
    >
      <div className="relative mx-auto w-full max-w-[17rem] overflow-hidden rounded-[1.6rem] bg-[#15111f] shadow-2xl ring-1 ring-white/15">
        <video
          ref={film}
          tabIndex={begun ? 0 : -1}
          className="block aspect-[9/16] w-full"
          poster={filmFile(lang, slug, "webp")}
          width={1080}
          height={1920}
          controls={begun}
          playsInline
          preload="none"
          aria-label={title}
          onError={() => begun && lost()}
        />
        {!begun && (
          <button
            type="button"
            onClick={play}
            className="group absolute inset-0 grid cursor-pointer place-items-center focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#af93fb]"
            aria-label={`${t("Play the video")}: ${title}`}
          >
            <span className="grid size-20 place-items-center rounded-full bg-[#af93fb] text-[#140e20] shadow-xl group-hover:bg-[#c4b1fc] motion-safe:transition-transform motion-safe:group-hover:scale-105">
              <svg viewBox="0 0 24 24" className="ml-1 size-9" aria-hidden>
                <path
                  d="M7 4.6v14.8a1 1 0 0 0 1.5.86l12.3-7.4a1 1 0 0 0 0-1.72L8.5 3.74A1 1 0 0 0 7 4.6Z"
                  fill="currentColor"
                />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="text-center sm:text-left">
        <h2 className="font-display text-3xl text-white md:text-4xl">
          {t("Watch it")}
        </h2>
        <p className="mt-3 text-lg leading-relaxed">
          {t(
            "The same steps in a short film. No sound: the words are on the picture.",
          )}
        </p>
        <p className="mt-3 text-[#c7c5d4]">
          {clock(seconds)} · {size.toFixed(1)} MB
        </p>
        <p role="status" className="mt-3 text-[#ffc9b8] empty:hidden">
          {failed &&
            t("The video couldn't load. Try again, or follow the steps below.")}
        </p>
      </div>
    </section>
  );
}
