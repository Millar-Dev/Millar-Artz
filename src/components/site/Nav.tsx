import {
  Link,
  useLoaderData,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Heart, Menu as MenuIcon, Search, UserRound, X } from "lucide-react";
import { useSavedArtworks } from "@/lib/saved";
import { categories, disciplines } from "@/lib/gallery-data";
import { ThemeToggle } from "./ThemeToggle";
import { BrandLockup } from "./BrandLogo";
import { LanguageSwitch } from "./LanguageSwitch";
import { CurrencySelect } from "./CurrencyProvider";
import { useLang, useT } from "@/lib/i18n";

/**
 * Primary navigation.
 *
 * Gallery, Explore, Journal, About, Collectors — and Commissions as the one
 * filled button, because it is the one thing a client comes to do. Gallery
 * and Explore open short plain lists under the bar; About opens the studio,
 * contact and the answers. Search, currency, language and theme sit at the
 * right on wide screens and inside the menu sheet on phones.
 *
 * The bar is frosted glass with a gradient through it, inset from the edges
 * with rounded ends: links on the left, the mark in the middle, round icon
 * buttons and the Commissions pill on the right.
 */
type MenuKey = "gallery" | "explore" | "about";
type BarLink = {
  to: string;
  label: string;
  menu?: MenuKey;
  /** Only on very wide screens in the bar: below that, six links run into
   *  the centred mark. Always in the phone menu and the Gallery menu. */
  wide?: boolean;
  /** A shorter Kiswahili word for the desktop bar, where the full phrase
   *  ("Jarida la Studio") wraps and pushes into the mark. The phone menu
   *  keeps the full phrase. */
  sw?: string;
};

const BAR: BarLink[] = [
  { to: "/gallery", label: "Gallery", menu: "gallery" },
  { to: "/portfolio", label: "Portfolio", wide: true, sw: "Jalada" },
  { to: "/paintings", label: "Explore", menu: "explore" },
  { to: "/journal", label: "Journal", sw: "Jarida" },
  { to: "/about", label: "About", menu: "about" },
  { to: "/collectors", label: "Collectors" },
];

const galleryCategories = categories.filter(
  (c) => c.value !== "all" && c.value !== "mural",
);

export function Nav() {
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const { ids: savedIds, ready: savedReady } = useSavedArtworks();
  const savedCount = savedReady ? savedIds.length : 0;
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
    // Lock the page on <html>, not <body>: with overflow-x: clip on both,
    // a hidden <body> becomes its own scroller and the sticky bar loses
    // its place at the top of the screen.
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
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
          <Link to="/portfolio" className={item} onClick={onPick}>
            {t("Portfolio — selected works")}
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
          <span aria-hidden="true" className="my-2 block h-px bg-ink/10" />
          <Link to="/easelbook" className={item} onClick={onPick}>
            {t("Easelbook app for artists")}
          </Link>
          <Link to="/tools" className={item} onClick={onPick}>
            {t("Pricing tools & guides")}
          </Link>
        </>
      );
    return (
      <>
        <Link to="/about" className={item} onClick={onPick}>
          {t("About the studio")}
        </Link>
        <Link to="/portfolio" hash="statement" className={item} onClick={onPick}>
          {t("Artist statement")}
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

  const circle =
    "h-9 w-9 items-center justify-center rounded-full border border-ink/20 text-ink/80 transition-colors hover:border-ink/50 hover:text-ink";

  return (
    <header className="sticky top-0 z-50 px-2 pt-2 text-ink sm:px-3 sm:pt-3">
      {/* Behind the bar: the page fades and blurs out just below it, so
          nothing scrolls through the gap above the floating bar. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(100%+1.25rem)] bg-gradient-to-b from-canvas via-canvas/80 to-transparent backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
      />
      <nav
        className={`glass mx-auto flex h-14 w-full max-w-[90rem] items-center justify-between gap-4 rounded-2xl px-3 transition-shadow md:h-16 md:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] ${
          scrolled ? "shadow-[0_10px_30px_-18px_rgba(8,19,15,0.45)]" : ""
        }`}
      >
        {/* Left on wide screens: the main words (Portfolio only from 2xl). */}
        {searching ? (
          <form
            onSubmit={submitSearch}
            className="hidden items-center gap-3 lg:flex"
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
          <ul className="hidden items-center gap-4 text-[13px] lg:flex xl:gap-6 xl:text-[14px] 2xl:gap-8">
            {BAR.map((l) => (
              <li
                key={l.label}
                className={`relative h-16 items-center ${l.wide ? "hidden 2xl:flex" : "flex"}`}
                onMouseEnter={() => l.menu && setMenu(l.menu)}
                onMouseLeave={() => l.menu && setMenu(null)}
              >
                <Link
                  to={l.to}
                  aria-current={isActive(l) ? "page" : undefined}
                  aria-haspopup={l.menu ? "true" : undefined}
                  aria-expanded={l.menu ? menu === l.menu : undefined}
                  onFocus={() => l.menu && setMenu(l.menu)}
                  className={`flex items-center gap-1 whitespace-nowrap border-b py-1 transition-colors ${
                    isActive(l)
                      ? "border-gold text-ink"
                      : "border-transparent text-ink/75 hover:text-ink"
                  }`}
                >
                  {lang === "sw" && l.sw ? l.sw : t(l.label)}
                  {l.menu && (
                    <ChevronDown
                      size={13}
                      aria-hidden="true"
                      className={`transition-transform ${menu === l.menu ? "rotate-180" : ""}`}
                    />
                  )}
                </Link>
                {l.menu && menu === l.menu && (
                  <div className="glass absolute left-[-1.25rem] top-[calc(100%-0.25rem)] w-64 rounded-2xl px-5 py-4 shadow-[0_18px_40px_-20px_rgba(8,19,15,0.5)]">
                    {menuLinks(l.menu, () => setMenu(null))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* The mark: left on phones, centred on wide screens. */}
        <Link
          to="/"
          className="min-w-0 shrink lg:justify-self-center"
          aria-label={t("MillerArtz — home")}
        >
          <BrandLockup
            className="text-[12px] min-[380px]:text-[13px] md:text-[15px]"
            markClassName="h-7 w-auto md:h-8"
            showTagline={false}
          />
        </Link>

        <div className="flex shrink-0 items-center gap-2 lg:justify-self-end">
          {!searching && (
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label={t("Search artworks...")}
              className={`${circle} hidden lg:inline-flex`}
            >
              <Search size={16} />
            </button>
          )}
          <Link
            to="/collectors"
            aria-label={t("Saved works")}
            title={t("Saved works")}
            className={`${circle} relative hidden sm:inline-flex`}
          >
            <Heart size={16} />
            {savedCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-semibold text-on-gold">
                {savedCount}
              </span>
            )}
          </Link>
          <Link
            to="/account"
            aria-label={t("Your account")}
            title={t("Your account")}
            className={`${circle} hidden md:inline-flex`}
          >
            <UserRound size={16} />
          </Link>
          <span className="hidden 2xl:flex">
            <CurrencySelect compact />
          </span>
          <span className="hidden px-1 xl:flex">
            <LanguageSwitch className="text-ink" />
          </span>
          <span className="hidden sm:flex">
            <ThemeToggle className={`${circle} inline-flex !h-9 !w-9`} />
          </span>
          <Link
            to="/commissions"
            className={`inline-flex items-center gap-2 rounded-full bg-gold px-3.5 py-2 text-[13px] font-medium text-on-gold transition-colors hover:bg-gold-soft sm:px-4 sm:text-sm ${
              pathname.startsWith("/commissions")
                ? "ring-2 ring-gold/30 ring-offset-2 ring-offset-canvas"
                : ""
            }`}
          >
            {t("Commissions")}
          </Link>
          <button
            className={`${circle} inline-flex lg:hidden`}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? t("Close") : t("Menu")}
          >
            {open ? <X size={17} /> : <MenuIcon size={17} />}
          </button>
        </div>
      </nav>

      {open && (
        // The page behind the open menu: covered, so nothing shows around
        // the bar or the sheet wherever the visitor had scrolled to.
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 -z-10 bg-canvas/95 backdrop-blur-lg lg:hidden"
        />
      )}
      {open && (
        // A full-height sheet under the bar: search first, the five words in
        // large type with their lists, then preferences — and the brand's
        // doorway pattern resting along the bottom.
        <div
          id="site-menu"
          className="glass fixed inset-x-2 bottom-2 top-[4.25rem] z-50 flex flex-col overflow-y-auto rounded-2xl sm:inset-x-3 md:top-[5rem] lg:hidden"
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
            <Link
              to="/account"
              className="mt-6 inline-flex items-center gap-2 text-[15px] text-ink/85 hover:text-gold"
            >
              <UserRound size={17} /> {t("Your account")}
            </Link>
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
