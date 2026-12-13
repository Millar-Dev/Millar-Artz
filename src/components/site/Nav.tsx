import {
  Link,
  useLoaderData,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { categories, disciplines } from "@/lib/gallery-data";
import { ThemeToggle } from "./ThemeToggle";
import { BrandLockup } from "./BrandLogo";
import { LanguageSwitch } from "./LanguageSwitch";
import { CurrencySelect } from "./CurrencyProvider";
import { useT } from "@/lib/i18n";

/**
 * Primary navigation.
 *
 * Gallery, Explore, Journal, About, Collectors — and Commissions as the one
 * filled button, because it is the one thing a client comes to do. Gallery
 * and Explore open short plain lists under the bar; About opens the studio,
 * contact and the answers. Search, currency, language and theme sit at the
 * right on wide screens and inside the menu sheet on phones.
 *
 * The bar is ivory and turns slightly translucent once the page scrolls under
 * it — readable at every point, never a floating pill.
 */
type MenuKey = "gallery" | "explore" | "about";
type BarLink = { to: string; label: string; menu?: MenuKey };

const BAR: BarLink[] = [
  { to: "/gallery", label: "Gallery", menu: "gallery" },
  { to: "/paintings", label: "Explore", menu: "explore" },
  { to: "/journal", label: "Journal" },
  { to: "/about", label: "About", menu: "about" },
  { to: "/collectors", label: "Collectors" },
];

const galleryCategories = categories.filter(
  (c) => c.value !== "all" && c.value !== "mural",
);

export function Nav() {
  const t = useT();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const root = useLoaderData({ from: "__root__", structuralSharing: false }) as
    { hasLessons?: boolean } | undefined;

  useEffect(() => {
    setOpen(false);
    setMenu(null);
    setSearching(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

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

  const isActive = (l: BarLink) => {
    if (l.menu === "explore")
      return (
        disciplines.some((d) => pathname.startsWith(d.slug)) ||
        pathname.startsWith("/learn")
      );
    if (l.menu === "gallery")
      return pathname.startsWith("/gallery") || pathname.startsWith("/murals");
    if (l.menu === "about")
      return ["/about", "/contact", "/faq"].some((p) => pathname.startsWith(p));
    return pathname.startsWith(l.to);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate({ to: "/gallery", search: q ? { q } : {} });
    setSearching(false);
    setOpen(false);
  };

  const menuLinks = (key: MenuKey, onPick?: () => void) => {
    const item = "block py-1.5 text-[15px] text-ink/80 hover:text-gold";
    if (key === "gallery")
      return (
        <>
          <Link to="/gallery" className={`${item} !text-ink`} onClick={onPick}>
            {t("All Works")}
          </Link>
          <Link
            to="/gallery"
            search={{ available: true }}
            className={item}
            onClick={onPick}
          >
            {t("Available now")}
          </Link>
          <Link to="/murals" className={item} onClick={onPick}>
            {t("Murals")}
          </Link>
          <span aria-hidden="true" className="my-2 block h-px bg-ink/10" />
          {galleryCategories.map((c) => (
            <Link
              key={c.value}
              to="/gallery"
              search={{ category: c.value }}
              className={item}
              onClick={onPick}
            >
              {t(c.label)}
            </Link>
          ))}
        </>
      );
    if (key === "explore")
      return (
        <>
          {disciplines.map((d) => (
            <Link
              key={d.id}
              to={d.slug}
              className={`${item} flex items-center gap-3`}
              onClick={onPick}
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0"
                style={{ backgroundColor: d.accent }}
              />
              {t(d.label)}
            </Link>
          ))}
          {root?.hasLessons && (
            <>
              <span aria-hidden="true" className="my-2 block h-px bg-ink/10" />
              <Link to="/learn" className={item} onClick={onPick}>
                {t("Learn")}
              </Link>
            </>
          )}
        </>
      );
    return (
      <>
        <Link to="/about" className={item} onClick={onPick}>
          {t("About the studio")}
        </Link>
        <Link to="/contact" className={item} onClick={onPick}>
          {t("Contact")}
        </Link>
        <Link to="/faq" className={item} onClick={onPick}>
          {t("FAQ")}
        </Link>
      </>
    );
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b text-ink transition-colors ${
        scrolled
          ? "border-ink/12 bg-canvas/90 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/80"
          : "border-transparent bg-canvas"
      }`}
    >
      <nav className="mx-auto flex h-16 w-full max-w-[90rem] items-center justify-between gap-4 px-4 md:h-[4.5rem] md:px-8">
        <Link
          to="/"
          className="min-w-0 shrink"
          aria-label={t("MillerArtz — home")}
        >
          <BrandLockup
            className="text-[12px] min-[380px]:text-[13px] md:text-[15px]"
            markClassName="h-7 w-auto md:h-9"
            showTagline={false}
          />
        </Link>

        {searching ? (
          <form
            onSubmit={submitSearch}
            className="hidden flex-1 items-center gap-3 lg:flex lg:max-w-xl"
            role="search"
          >
            <Search size={16} className="text-ink/70" aria-hidden="true" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setSearching(false)}
              placeholder={t("Search artworks...")}
              aria-label={t("Search artworks...")}
              className="w-full border-b border-ink/30 bg-transparent py-1.5 text-[15px] placeholder:text-ink/60 focus:border-ink focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSearching(false)}
              aria-label={t("Close")}
              className="text-ink/70 hover:text-ink"
            >
              <X size={18} />
            </button>
          </form>
        ) : (
          <ul className="hidden items-center gap-7 text-[15px] lg:flex xl:gap-9">
            {BAR.map((l) => (
              <li
                key={l.label}
                className="relative flex h-[4.5rem] items-center"
                onMouseEnter={() => l.menu && setMenu(l.menu)}
                onMouseLeave={() => l.menu && setMenu(null)}
              >
                <Link
                  to={l.to}
                  aria-current={isActive(l) ? "page" : undefined}
                  aria-haspopup={l.menu ? "true" : undefined}
                  aria-expanded={l.menu ? menu === l.menu : undefined}
                  onFocus={() => l.menu && setMenu(l.menu)}
                  className={`flex items-center gap-1 border-b py-1 transition-colors ${
                    isActive(l)
                      ? "border-gold text-ink"
                      : "border-transparent text-ink/75 hover:text-ink"
                  }`}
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
                  <div className="absolute left-[-1.25rem] top-full w-64 border border-t-0 border-ink/12 bg-canvas px-5 py-4">
                    {menuLinks(l.menu, () => setMenu(null))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {!searching && (
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label={t("Search artworks...")}
              className="hidden h-8 w-8 items-center justify-center text-ink/70 hover:text-ink lg:inline-flex"
            >
              <Search size={17} />
            </button>
          )}
          <span className="hidden xl:flex">
            <CurrencySelect compact />
          </span>
          <span className="hidden sm:flex">
            <LanguageSwitch className="text-ink" />
          </span>
          <span className="hidden sm:flex">
            <ThemeToggle className="text-ink/70 hover:text-ink" />
          </span>
          <Link
            to="/commissions"
            className={`bg-gold px-3 py-2 text-[13px] font-medium text-on-gold transition-colors hover:bg-gold-soft sm:px-4 sm:text-sm ${
              pathname.startsWith("/commissions")
                ? "underline underline-offset-4"
                : ""
            }`}
          >
            {t("Commissions")}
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
        // A full-height sheet under the bar: search first, the five words in
        // large type with their lists, then preferences — and the brand's
        // doorway pattern resting along the bottom.
        <div
          id="site-menu"
          className="fixed inset-x-0 bottom-0 top-16 z-50 flex flex-col overflow-y-auto bg-canvas md:top-[4.5rem] lg:hidden"
        >
          <div className="px-5 pb-8 pt-4">
            <form
              onSubmit={submitSearch}
              role="search"
              className="flex items-center gap-3 border-b border-ink/25 pb-2"
            >
              <Search size={16} className="text-ink/70" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Search artworks...")}
                aria-label={t("Search artworks...")}
                className="w-full bg-transparent py-1.5 text-base placeholder:text-ink/60 focus:outline-none"
              />
            </form>
            <ul className="mt-4">
              {BAR.map((l) => (
                <li key={l.label} className="border-b border-ink/12">
                  {l.menu ? (
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 font-display text-[1.75rem] text-ink [&::-webkit-details-marker]:hidden">
                        {t(l.label)}
                        <ChevronDown
                          size={20}
                          className="text-ink/70 transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <div className="pb-4 pl-1">
                        {menuLinks(l.menu, () => setOpen(false))}
                      </div>
                    </details>
                  ) : (
                    <Link
                      to={l.to}
                      className="block py-3.5 font-display text-[1.75rem] text-ink"
                      aria-current={isActive(l) ? "page" : undefined}
                    >
                      {t(l.label)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <LanguageSwitch className="text-base text-ink" />
              <CurrencySelect />
              <ThemeToggle className="text-ink/70 hover:text-ink" />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pattern-doorways mt-auto h-24 shrink-0"
          />
        </div>
      )}
    </header>
  );
}
