import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

import appCss from "../styles.css?url";
import { getSiteSettings } from "@/lib/data/site-settings";
import { hasPublishedLessons } from "@/lib/data/learn";
import { departmentsWithMedia } from "@/lib/data/content";
import { absoluteUrl, jsonLd, siteGraph } from "@/lib/seo";
import { langFromPath, loadSwDict, localizePath, setSwDict, useLang, useT } from "@/lib/i18n";
import { VisitTracker } from "@/components/site/VisitTracker";
import { CurrencyProvider } from "@/components/site/CurrencyProvider";

function NotFoundComponent() {
  const t = useT();
  return (
    <div className="flex min-h-screen items-center bg-canvas px-4 md:px-8">
      {/* Without this the browser tab is blank on any mistyped link. */}
      <title>{t("Page not found — MillerArtz")}</title>
      <div className="max-w-md">
        <p className="text-sm text-ink/70">MillerArtz / 404</p>
        <h1 className="mt-3 font-display text-5xl text-ink">
          {t("Page not found")}
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed text-ink/75">
          {t("This canvas is blank. The page you're looking for isn't part of the collection.")}
        </p>
        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-gold px-6 py-3.5 text-[15px] font-medium text-on-gold transition-colors hover:bg-gold-soft"
          >
            {t("Return home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

// The router hands the error over as `unknown` — anything can be thrown — so
// it is only logged, never rendered.
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const lang = useLang();
  const t = useT();

  return (
    <div className="flex min-h-screen items-center bg-canvas px-4 md:px-8">
      <div className="max-w-md">
        <h1 className="font-display text-4xl text-ink">
          {t("This page didn't load")}
        </h1>
        <p className="mt-3 text-[17px] text-ink/75">
          {t("Something went wrong. You can try again or return to the studio.")}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-gold px-6 py-3.5 text-[15px] font-medium text-on-gold transition-colors hover:bg-gold-soft"
          >
            {t("Try again")}
          </button>
          <a
            href={localizePath("/", lang)}
            className="inline-flex items-center justify-center border border-ink px-6 py-3.5 text-[15px] font-medium text-ink transition-colors hover:bg-ink hover:text-canvas"
          >
            {t("Go home")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: ({ loaderData, matches }) => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "author", content: "Miller S.K." },
        { name: "theme-color", content: "#F7F3EA" },
        // Explicitly allow large image previews — the work is the point, and
        // Google otherwise defaults to a small thumbnail in results.
        {
          name: "robots",
          content: "index, follow, max-image-preview:large",
        },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "MillerArtz" },
        // The share image itself is set per page by seoMeta().
        { name: "twitter:card", content: "summary_large_image" },
        // ISO 3166-2 code for Arusha region.
        { name: "geo.region", content: "TZ-01" },
        { name: "geo.placename", content: "Arusha, Tanzania" },
      ],
      // Who the studio is, once, on every page. Built from the saved settings
      // so the social profiles count as the same identity.
      scripts: [jsonLd(siteGraph(loaderData))],
      links: [
        { rel: "stylesheet", href: appCss },
        // The same page in each language, so search engines show Swahili
        // speakers the Swahili page. The Studio is English-only.
        ...alternates(matches[matches.length - 1]?.pathname ?? "/"),
        /* Google only shows a site's icon beside its search results when the
           icon is square and a multiple of 48px, so those sizes lead. The
           .ico also answers at /favicon.ico, the address crawlers try first;
           the SVG is for browser tabs, which scale it cleanly. */
        { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
        { rel: "icon", href: "/favicon-48.png", type: "image/png", sizes: "48x48" },
        { rel: "icon", href: "/favicon-96.png", type: "image/png", sizes: "96x96" },
        { rel: "icon", href: "/favicon-192.png", type: "image/png", sizes: "192x192" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        {
          rel: "apple-touch-icon",
          href: "/apple-touch-icon.png",
          sizes: "180x180",
        },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&family=Space+Grotesk:wght@700&display=swap",
        },
      ],
    }),
    // Loaded once here rather than per-route, since the Footer (on every
    // page) needs the artist's contact details and social links.
    // The language of the address travels with the settings every page
    // already loads, so each route's head() can read it (see langOf).
    loader: async ({ location }) => {
      const lang = langFromPath(location.publicHref);
      const [settings, hasLessons, liveDepartments, swDict] = await Promise.all([
        getSiteSettings(),
        // The navigation shows Learn only when there is something to read,
        // and a department only once it has work to show.
        hasPublishedLessons().catch(() => false),
        departmentsWithMedia().catch(() => [] as string[]),
        // Load the Kiswahili dictionary only for /sw pages — English visitors
        // never download it. On the server this populates the module for the
        // SSR render; the dictionary is also returned so the browser has it
        // at hydration (see RootComponent). On an English page this stays
        // undefined and the i18n-sw chunk is never fetched.
        lang === "sw" ? loadSwDict().catch(() => undefined) : Promise.resolve(undefined),
      ]);
      setSwDict(swDict);
      return {
        ...settings,
        hasLessons,
        liveDepartments,
        lang,
        swDict,
      };
    },
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  },
);

// Warm ivory is the brand's primary background, so light is the default state
// and the gallery-charcoal night mode is opt-in. This runs before first paint so a
// saved "dark" preference never flashes the light theme first.
const themeBootScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

function alternates(path: string) {
  if (/^\/studio(\/|$)/.test(path)) return [];
  return [
    { rel: "alternate", hrefLang: "en", href: absoluteUrl(localizePath(path, "en")) },
    { rel: "alternate", hrefLang: "sw", href: absoluteUrl(localizePath(path, "sw")) },
    { rel: "alternate", hrefLang: "x-default", href: absoluteUrl(localizePath(path, "en")) },
  ];
}

function RootShell({ children }: { children: ReactNode }) {
  const lang = useLang();
  return (
    <html lang={lang}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const settings = Route.useLoaderData();

  // On the browser, make the dehydrated Kiswahili dictionary active before any
  // child renders, so the first /sw paint hydrates in Kiswahili with no flash
  // or mismatch. The loader already did this on the server; it doesn't re-run
  // on hydration, so set it here too. Synchronous (not an effect) so it is in
  // place for the children rendered in this same pass.
  if (typeof window !== "undefined") {
    setSwDict((settings as { swDict?: Record<string, string> } | undefined)?.swDict);
  }

  return (
    <QueryClientProvider client={queryClient}>
      {/* One set of exchange rates and one currency choice for every page. */}
      <CurrencyProvider settings={settings}>
        <Outlet />
      </CurrencyProvider>
      <VisitTracker />
    </QueryClientProvider>
  );
}
