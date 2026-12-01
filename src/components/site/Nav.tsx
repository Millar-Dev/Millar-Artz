import { Link, useLoaderData, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { categories, disciplines } from "@/lib/gallery-data";
import { ThemeToggle } from "./ThemeToggle";
import { BrandLockup } from "./BrandLogo";
import { LanguageSwitch } from "./LanguageSwitch";
import { useT } from "@/lib/i18n";

/**
 * Primary navigation.
 *
 * Five plain words, the way most artists' and galleries' sites do it: Work,
 * Murals, Disciplines, About, Contact — plus Learn once a lesson is
 * published. Everything else (FAQ, the Easelbook app, training, the
 * newsletter) is one level down, in the phone menu and the footer, rather
 * than crowding the bar. "Commission a piece" is the one coloured thing in
 * the bar, because it is the one thing a client comes to do.
 *
 * Work opens a short list of the painting categories; Disciplines lists the
 * five departments. Both are plain lists under the bar, not floating cards.
 */
type BarLink = { to: string; label: string; menu?: "work" | "disciplines" };

/** Reachable from the menu and the footer rather than the bar. */
const secondaryLinks = [
  { to: "/faq", label: "FAQ" },
  { to: "/learn/training", label: "Training & coaching" },
  { to: "/easelbook", label: "Easelbook app" },
  { to: "/subscription", label: "Subscribe" },
] as const;

const paintingCategories = categories.filter(
  (c) => c.value !== "all" && c.value !== "mural",
);

export function Nav() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<"work" | "disciplines" | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const root = useLoaderData({ from: "__root__", structuralSharing: false }) as
    { hasLessons?: boolean } | undefined;

  const barLinks: BarLink[] = [
    { to: "/gallery", label: "Work", menu: "work" },
    { to: "/murals", label: "Murals" },
    { to: "/paintings", label: "Disciplines", menu: "disciplines" },
    { to: "/about", label: "About" },
    ...(root?.hasLessons ? [{ to: "/learn", label: "Learn" }] : []),
    { to: "/contact", label: "Contact" },
  ];

  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (l: BarLink) =>
    l.menu === "disciplines"
      ? disciplines.some((d) => pathname.startsWith(d.slug))
      : l.menu === "work"
        ? pathname.startsWith("/gallery")
        : pathname.startsWith(l.to);

  return (
    <header className="sticky top-0 z-50 border-b border-ink/12 bg-canvas text-ink">
      <nav className="mx-auto flex h-16 w-full max-w-[90rem] items-center justify-between gap-4 px-4 md:px-8">
        <Link
          to="/"
          className="min-w-0 shrink"
          aria-label={t("MillerArtz — home")}
        >
          <BrandLockup
            className="text-[12px] min-[380px]:text-[13px] md:text-[15px]"
            markClassName="h-7 w-auto md:h-8"
            showTagline={false}
          />
        </Link>

        <ul className="hidden items-center gap-7 text-[15px] lg:flex xl:gap-9">
          {barLinks.map((l) => (
            <li
              key={l.label}
              className="relative flex h-16 items-center"
              onMouseEnter={() => l.menu && setMenu(l.menu)}
              onMouseLeave={() => l.menu && setMenu(null)}
            >
              <Link
                to={l.to}
                className={`flex items-center gap-1 border-b py-1 transition-colors ${
                  isActive(l)
                    ? "border-ink text-ink"
                    : "border-transparent text-ink/70 hover:text-ink"
                }`}
                aria-current={isActive(l) ? "page" : undefined}
              >
                {t(l.label)}
                {l.menu && (
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`transition-transform ${menu === l.menu ? "rotate-180" : ""}`}
                  />
                )}
              </Link>

              {l.menu && menu === l.menu && (
                <div className="absolute left-[-1.25rem] top-full w-64 border border-t-0 border-ink/12 bg-canvas py-3">
                  {l.menu === "work" ? (
                    <>
                      <Link
                        to="/gallery"
                        className="block px-5 py-1.5 text-sm text-ink hover:text-gold"
                      >
                        {t("All Works")}
                      </Link>
                      {paintingCategories.map((c) => (
                        <Link
                          key={c.value}
                          to="/gallery"
                          search={{ category: c.value }}
                          className="block px-5 py-1.5 text-sm text-ink/70 hover:text-gold"
                        >
                          {t(c.label)}
                        </Link>
                      ))}
                    </>
                  ) : (
                    disciplines.map((d) => (
                      <Link
                        key={d.id}
                        to={d.slug}
                        className="flex items-center gap-3 px-5 py-1.5 text-sm text-ink/80 hover:text-gold"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0"
                          style={{ backgroundColor: d.accent }}
                        />
                        {t(d.label)}
                      </Link>
                    ))
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <span className="hidden sm:flex">
            <LanguageSwitch className="text-ink" />
          </span>
          <span className="hidden sm:flex">
            <ThemeToggle className="text-ink/70 hover:text-ink" />
          </span>
          <Link
            to="/contact"
            search={{ type: "commission" }}
            className="bg-gold px-3 py-2 text-[13px] font-medium text-on-gold transition-colors hover:bg-gold-soft sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">{t("Commission")}</span>
            <span className="hidden sm:inline">{t("Commission a piece")}</span>
          </Link>
          <button
            className="px-1 py-2 text-sm text-ink lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
          >
            {open ? t("Close") : t("Menu")}
          </button>
        </div>
      </nav>

      {open && (
        // A full-height sheet under the bar: the same five words in large
        // type, then everything that lives one level down.
        <div
          id="site-menu"
          className="fixed inset-x-0 bottom-0 top-16 z-50 overflow-y-auto bg-canvas px-5 pb-10 pt-4 lg:hidden"
        >
          <ul className="border-t border-ink/12">
            {barLinks.map((l) => (
              <li key={l.label} className="border-b border-ink/12">
                <Link
                  to={l.to}
                  className="block py-3.5 font-display text-2xl text-ink"
                  aria-current={isActive(l) ? "page" : undefined}
                >
                  {t(l.label)}
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-sm text-ink/60">{t("Disciplines")}</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {disciplines.map((d) => (
              <li key={d.id}>
                <Link
                  to={d.slug}
                  className="flex items-center gap-2.5 py-2 text-[15px] text-ink"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2"
                    style={{ backgroundColor: d.accent }}
                  />
                  {t(d.label)}
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-sm text-ink/60">{t("More")}</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {secondaryLinks.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="block py-2 text-[15px] text-ink">
                  {t(l.label)}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-center justify-between border-t border-ink/12 pt-5">
            <LanguageSwitch className="text-base text-ink" />
            <ThemeToggle className="text-ink/70 hover:text-ink" />
          </div>
        </div>
      )}
    </header>
  );
}
