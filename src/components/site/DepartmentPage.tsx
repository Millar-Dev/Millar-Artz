import { Link } from "@tanstack/react-router";
import { Layout } from "./Layout";
import { DisciplineMark } from "./BrandLogo";
import { disciplineIcons } from "./discipline-icons";
import type { Discipline } from "@/lib/gallery-data";
import { DepartmentMedia } from "./DepartmentMedia";
import type { MediaItemRow } from "@/lib/data/content";
import {
  btnPrimary,
  btnSecondary,
  container,
  DisciplineList,
  Section,
} from "./Editorial";
import { useT } from "@/lib/i18n";

/**
 * The page every department shares.
 *
 * The five disciplines are siblings, so they get one layout driven by the
 * data in `disciplines` rather than five hand-built pages that would drift
 * apart. A department shows its colour in exactly two places — the keystone
 * of its mark and its section rules — and otherwise sits on the same white
 * wall as the rest of the site.
 *
 * Painting passes `children` — it has an archive to show. The other four are
 * open for commission and say so plainly, rather than staging an empty
 * gallery grid to look busier than the department currently is.
 */
export function DepartmentPage({
  discipline,
  media = [],
  children,
}: {
  discipline: Discipline;
  /** Photographs and video the artist added in the Studio. */
  media?: MediaItemRow[];
  children?: React.ReactNode;
}) {
  const t = useT();
  const label = t(discipline.label);
  const Icon = disciplineIcons[discipline.id];

  return (
    <Layout dept={{ accent: discipline.accent, hue: discipline.hue }}>
      {/* ── Opening: name, what it is, how to start ────────────────── */}
      <section
        className={`${container} grid gap-10 pb-12 pt-10 md:pt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-20 lg:pb-20`}
      >
        <div className="min-w-0 max-w-3xl">
          <p className="text-sm text-ink/70">
            <Link to="/" className="hover:text-ink">
              MillerArtz
            </Link>
            {" / "}
            <span style={{ color: "var(--dept-on)" }}>{label}</span>
          </p>
          <h1 className="mt-3 font-display text-[2.6rem] leading-[1.05] text-ink md:text-7xl">
            {t(discipline.tagline)}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/75">
            {t(discipline.intro)}
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              to="/commissions"
              search={{ type: discipline.id }}
              className={btnPrimary}
            >
              {t("Commission {name}", { name: label.toLowerCase() })}
            </Link>
            {discipline.status === "live" && (
              <Link to="/gallery" className={`${btnSecondary} text-ink`}>
                {t("Browse the archive")}
              </Link>
            )}
          </div>
        </div>
        {/* The department mark — the arch it shares with the other four,
            its own object standing in the doorway. */}
        <DisciplineMark
          icon={Icon}
          accent={discipline.accent}
          className="h-auto w-28 text-ink md:w-40"
          title={`${label} — MillerArtz`}
        />
      </section>

      {/* ── What the department takes on ───────────────────────────── */}
      <Section title={t("What we take on")}>
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {discipline.offerings.map((item) => (
            <li
              key={item}
              className="border-b border-ink/15 py-4 text-[17px] text-ink"
            >
              {t(item)}
            </li>
          ))}
        </ul>
      </Section>

      {/* Painting's archive; the other four show whatever has been added
          in the Studio, and say so honestly while that is nothing. */}
      {children ?? (
        <>
          <DepartmentMedia items={media} accent={discipline.accent} />
          {media.length === 0 && <NotYetArchived discipline={discipline} />}
        </>
      )}

      {/* ── The other four ─────────────────────────────────────────── */}
      <Section
        title={t("The other four")}
        intro={t(
          "One threshold, five disciplines. A commission can cross between them — a score for a film, a sculpture for a stage.",
        )}
      >
        <DisciplineList exclude={discipline.id} />
      </Section>
    </Layout>
  );
}

/** Shown by the four departments that take commissions but have no archive on
 *  the site yet. Saying so is better than a grid of placeholders. */
function NotYetArchived({ discipline }: { discipline: Discipline }) {
  const t = useT();
  return (
    <section className="bg-paper">
      <div
        className={`${container} grid gap-8 py-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-16`}
      >
        <div
          className="max-w-2xl border-l-2 pl-6"
          style={{ borderColor: "var(--dept)" }}
        >
          <p className="text-sm text-ink/70">{t("Open for commission")}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight text-ink md:text-4xl">
            {t("The work is happening. The archive isn't online yet.")}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
            {t(
              "{name} commissions are open now and briefs are answered the same way as any other department — a conversation first, then a quotation. Recordings, footage and photographs of past work are shared on request while this page fills out.",
              { name: t(discipline.label) },
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link
            to="/commissions"
            search={{ type: discipline.id }}
            className={btnPrimary}
          >
            {t("Start a conversation")}
          </Link>
          <Link to="/subscription" className={`${btnSecondary} text-ink`}>
            {t("Get told when it lands")}
          </Link>
        </div>
      </div>
    </section>
  );
}
