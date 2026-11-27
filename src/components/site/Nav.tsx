import { Link, useLoaderData, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { categories, disciplines } from "@/lib/gallery-data";
import { ThemeToggle } from "./ThemeToggle";
import { BrandLockup } from "./BrandLogo";
import { LanguageSwitch } from "./LanguageSwitch";
import { useT } from "@/lib/i18n";

/**
 * Primary navigation.
 *
 * The bar carries only what a visitor can actually use today: home, the
 * painting department and its archive, the answers, and a way to get in
 * touch. Music, dance, sculpting and acrobatics have no work to show yet, so
 * they would be four doors onto empty rooms; they stay one tap away in the
 * phone menu, on the home directory and in the footer, and return to the bar
 * when they have something behind them. Learn appears by itself as soon as a
 * lesson is published.
 *
 * Painting carries a dropdown of its own disciplines — hyperrealism, murals
 * and the rest — which is where the old gallery menu went.
 */
const primaryLinks = [
  { to: "/", label: "Home" },
  { to: "/paintings", label: "Paintings" },
  { to: "/gallery", label: "Full archive" },
  { to: "/murals", label: "Murals" },
  { to: "/faq", label: "FAQ" },
  { to: "/easelbook", label: "Easelbook app" },
  { to: "/contact", label: "Contact" },
] as const;

/** Open for commission, but with no archive on the site yet. */
const departmentLinks = disciplines
  .filter((d) => d.id !== "painting")
  .map((d) => ({ to: d.slug, label: d.label }));

/** Reachable, just not the first thing anyone needs. */
const minorLinks = [
  { to: "/about", label: "About" },
  { to: "/learn", label: "Learn" },
  { to: "/learn/training", label: "Training & coaching" },
  { to: "/subscription", label: "Subscribe" },
] as const;

const paintingCategories = categories.filter((c) => c.value !== "all");

export function Nav() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [paintingMenuOpen, setPaintingMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Learn earns its place in the bar once there is something to read.
  const root = useLoaderData({ from: "__root__", structuralSharing: false }) as
    | { hasLessons?: boolean; liveDepartments?: string[] }
    | undefined;
  // A department earns its place in the bar once it has work to show, and
  // Learn once a lesson is published — so the bar never leads to an empty
  // room, and nothing has to be edited in code when one fills up.
  const liveDepartments = disciplines.filter(
    (d) => d.id !== "painting" && (root?.liveDepartments ?? []).includes(d.id),
  );
  const barLinks = [
    ...primaryLinks.slice(0, 3),
    ...liveDepartments.map((d) => ({ to: d.slug, label: d.label })),
    ...(root?.hasLessons ? [{ to: "/learn", label: "Learn" } as const] : []),
    ...primaryLinks.slice(3),
  ];

  useEffect(() => {
    setOpen(false);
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

  return (
    // A straight bar fixed to the top edge, like the rail a studio wall hangs
    // from — not a floating pill. It sits flush with the page so the first
    // thing under it is the work, with no scrim or shadow between them.
    <header className="sticky top-0 z-50 border-b border-white/10 bg-band">
      <div className="relative">
        <nav className="mx-auto flex h-14 w-full max-w-[90rem] items-center justify-between px-4 md:h-16 md:px-8">
          <Link
            to="/"
            className="min-w-0 shrink text-band-foreground"
            aria-label={t("MillerArtz — home")}
          >
            {/* The band scopes --brand-accent to the light rose itself, so the
                mark and the ARTZ lettering both inherit the right one here. */}
            <BrandLockup
              className="text-[12px] min-[380px]:text-[13px] md:text-[15px]"
              markClassName="h-7 w-auto md:h-8"
              accentClassName="text-brand-accent"
              showTagline={false}
            />
          </Link>

          <div className="hidden items-center gap-5 text-[10px] font-semibold uppercase tracking-[0.12em] lg:flex xl:gap-7 xl:text-[11px]">
            {barLinks.map((l) =>
              l.to === "/paintings" ? (
                <div
                  key={l.to}
                  // Full bar height, so the menu opens flush under the bar
                  // and the pointer never crosses a gap that closes it.
                  className="relative flex h-16 items-center"
                  onMouseEnter={() => setPaintingMenuOpen(true)}
                  onMouseLeave={() => setPaintingMenuOpen(false)}
                >
                  <Link
                    to={l.to}
                    className="flex items-center gap-1 text-band-foreground/80 transition-colors hover:text-gold"
                    activeProps={{ className: "!text-gold", "aria-current": "page" }}
                  >
                    {t(l.label)}
                    <ChevronDown
                      size={12}
                      className={`transition-transform ${paintingMenuOpen ? "rotate-180" : ""}`}
                    />
                  </Link>
                  {paintingMenuOpen && (
                    <div className="animate-fade absolute left-1/2 top-full w-72 -translate-x-1/2 border border-t-0 border-white/10 bg-band p-4 pt-6">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                        {paintingCategories.map((c) => (
                          <Link
                            key={c.value}
                            to="/gallery"
                            search={{ category: c.value }}
                            className="text-left text-[10px] font-semibold uppercase tracking-[0.15em] text-band-foreground/80 transition-colors hover:text-gold"
                          >
                            {t(c.label)}
                          </Link>
                        ))}
                      </div>
                      <Link
                        to="/murals"
                        className="mt-4 block border-t border-band-foreground/10 pt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-band-foreground/80 hover:text-gold"
                      >
                        {t("Murals")}
                      </Link>
                      <Link
                        to="/gallery"
                        className="mt-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-gold"
                      >
                        {t("View full archive →")}
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={l.to}
                  to={l.to}
                  className="text-band-foreground/80 transition-colors hover:text-gold"
                  activeProps={{ className: "!text-gold", "aria-current": "page" }}
                  activeOptions={{ exact: l.to === "/" }}
                >
                  {t(l.label)}
                </Link>
              ),
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3">
            <Link
              to="/contact"
              search={{ type: "commission" }}
              className="bg-gold px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-band transition-colors hover:bg-gold-soft sm:px-4 sm:py-2 sm:text-[11px] sm:tracking-[0.15em]"
            >
              {t("Commission")}
            </Link>
            {/* On phones the switch lives in the menu, so the bar has room
                for the commission button beside the name. */}
            <span className="hidden sm:flex">
              <LanguageSwitch className="text-band-foreground" />
            </span>
            {/* `!` because the toggle's own default is ink, which is plum —
                invisible on this plum bar. */}
            <span className="hidden sm:flex">
              <ThemeToggle className="!text-band-foreground/70 hover:!text-gold" />
            </span>
            <button
              className="text-band-foreground lg:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label={t("Toggle menu")}
              aria-expanded={open}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </div>

      {open && (
        <>
          {/* Tapping the page behind closes the menu. */}
          <div
            className="fixed inset-0 z-40 bg-band/60 lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          {/* Fixed, not absolute: an absolute child of a sticky header is
              placed against the header's position at the top of the document,
              so from the foot of a long page the menu opened thousands of
              pixels above the screen. It drops straight down from the bar,
              full width, rather than floating as a card. */}
          <div className="animate-fade fixed inset-x-0 top-14 z-50 max-h-[calc(100svh-3.5rem)] overflow-y-auto border-b border-white/10 bg-band px-6 pb-8 pt-2 md:top-16 md:max-h-[calc(100svh-4rem)] lg:hidden">
            <div className="flex flex-col">
              {primaryLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="border-b border-band-foreground/10 py-3.5 text-sm font-semibold uppercase tracking-[0.15em] text-band-foreground"
                  activeProps={{ className: "!text-gold", "aria-current": "page" }}
                  activeOptions={{ exact: l.to === "/" }}
                >
                  {t(l.label)}
                </Link>
              ))}

              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.25em] text-band-foreground/40">
                {t("Departments")}
              </p>
              <div className="mt-2 flex flex-col">
                {departmentLinks.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setOpen(false)}
                    className="py-2.5 text-xs font-medium uppercase tracking-[0.15em] text-band-foreground/60"
                    activeProps={{ className: "!text-gold", "aria-current": "page" }}
                  >
                    {t(l.label)}
                  </Link>
                ))}
              </div>

              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.25em] text-band-foreground/40">
                {t("More")}
              </p>
              <div className="mt-2 flex flex-col">
                {minorLinks.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setOpen(false)}
                    className="py-2.5 text-xs font-medium uppercase tracking-[0.15em] text-band-foreground/60"
                    activeProps={{ className: "!text-gold", "aria-current": "page" }}
                  >
                    {t(l.label)}
                  </Link>
                ))}
              </div>

              <Link
                to="/contact"
                search={{ type: "commission" }}
                onClick={() => setOpen(false)}
                className="mt-6 inline-flex items-center justify-center bg-gold px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-band"
              >
                {t("Start a Commission")}
              </Link>

              <div className="mt-6 flex items-center justify-center gap-4">
                <LanguageSwitch className="text-sm text-band-foreground" />
                <ThemeToggle className="!text-band-foreground/70 hover:!text-gold" />
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
