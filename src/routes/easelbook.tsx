import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  Apple,
  ArrowDown,
  Check,
  ChevronDown,
  Download,
  Globe,
  Laptop,
  Monitor,
  Smartphone,
  WifiOff,
} from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  absoluteUrl,
  canonical,
  faqGraph,
  jsonLd,
  seoMeta,
  SITE_URL,
} from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * Easelbook — the studio and business app for artists, made by MillerArtz.
 *
 * The page wears the app's own colours (ink and gold) rather than the
 * gallery's, so it reads as the app's home on the studio site.
 *
 * Downloads: until the app is in the stores, every platform gets its build
 * from the public releases repository. When a store listing goes live, fill
 * in STORES below — the Android and iPhone cards then send people to the
 * store instead, and nothing else on the page needs changing.
 */
const STORES: { play: string | null; appStore: string | null } = {
  // play: "https://play.google.com/store/apps/details?id=com.artflow.business",
  play: null,
  appStore: null,
};

// Every button goes through easelbookapp.com/get/..., which counts the
// download for the Easelbook stats page and goes straight on to the latest
// file on the Easelbook release page.
const GET = "https://www.easelbookapp.com/get";
const FILES = {
  android: `${GET}/android?from=millerartz`,
  windows: `${GET}/windows?from=millerartz`,
  mac: `${GET}/mac?from=millerartz`,
};
const A = "/easelbook";

type Device = "android" | "ios" | "windows" | "mac" | "other";

function detectDevice(): Device {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  const iPadOs =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || iPadOs) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Windows/i.test(ua)) return "windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "mac";
  return "other";
}

/**
 * Which set of app screenshots to show. The app's own screenshots exist in
 * shillings and in dollars: visitors in Tanzania see shillings, everyone
 * else dollars. Decided on the server from Vercel's country header, so the
 * first paint is already right; a currency the visitor picked on this site
 * wins once the page is live.
 */
type Shots = "tzs" | "usd";

const visitorShots = createServerFn({ method: "GET" }).handler(
  async (): Promise<Shots> => {
    const country = (
      getRequestHeader("x-vercel-ip-country") ?? ""
    ).toUpperCase();
    // Unknown (local preview, privacy relays): the studio's home currency.
    return country === "" || country === "TZ" ? "tzs" : "usd";
  },
);

const ShotsContext = createContext<Shots>("tzs");

/** "screens/invoice" → the file in the visitor's currency. */
function useShot() {
  const set = useContext(ShotsContext);
  return (path: string) =>
    `${A}/${set === "usd" ? path.replace(/^(screens|showcase)\//, "$1-usd/") : path}.webp`;
}

export const Route = createFileRoute("/easelbook")({
  loader: async () => ({ shots: await visitorShots() }),
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    const title = t(
      "Easelbook — Art Business App for Artists: Price, Invoice & Get Paid | Free Download",
    );
    const description = t(
      "Easelbook is the studio business app for artists: price commissions and murals, send quotes and invoices, track payments, expenses and profit. Free download for Android, iPhone, Windows, Mac and the web.",
    );
    return {
      meta: [
        {
          name: "keywords",
          content: t(
            "Easelbook, Easelbook app, download Easelbook, Easelbook download, Easel book, art business app, app for artists, studio business app, artist invoice app, invoices for artists, quotes for artists, commission pricing calculator, how to price artwork, how to price a mural, mural pricing calculator, art pricing app, artist payment tracker, artist expense tracker, art business reports, profit and loss for artists, art business management, art studio management software, art logistics, client management for artists, art portfolio app, artist community app, creative business app, freelance artist app, muralist app, painter app, art business Tanzania, Arusha, Kenya, East Africa artists, MillerArtz app, programu ya wasanii, ankara kwa wasanii",
          ),
        },
        { name: "application-name", content: "Easelbook" },
        ...seoMeta(
          title,
          description,
          "/easelbook",
          {
            url: absoluteUrl(`${A}/easelbook-banner.jpg`),
            alt: t(
              "Easelbook — the studio business app for artists. Projects, quotes, invoices and money in one place.",
            ),
            width: 1024,
            height: 500,
          },
          lang,
        ),
      ],
      links: [canonical("/easelbook", lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "@id": `${SITE_URL}/easelbook#app`,
          name: "Easelbook",
          alternateName: [
            "Easelbook app",
            "Easel book",
            "Easelbook by MillerArtz",
          ],
          url: `${SITE_URL}/easelbook`,
          sameAs: ["https://www.easelbookapp.com"],
          image: absoluteUrl(`${A}/icon.svg`),
          applicationCategory: "BusinessApplication",
          applicationSubCategory: "Art business and studio management",
          operatingSystem: "Android, iOS, Windows, macOS, Web",
          inLanguage: ["en", "sw"],
          isAccessibleForFree: true,
          description,
          downloadUrl: [FILES.android, FILES.windows, FILES.mac],
          installUrl: `${SITE_URL}/easelbook#download`,
          featureList: appFeatureList,
          screenshot: [
            absoluteUrl(`${A}/easelbook-banner.jpg`),
            ...[
              "screens/dashboard",
              "screens/price-artwork",
              "screens/price-mural",
              "screens/invoice",
              "screens/record-payment",
              "screens/community",
            ].map((n) => absoluteUrl(`${A}/${n}.webp`)),
          ],
          audience: {
            "@type": "Audience",
            audienceType:
              "Painters, muralists, illustrators and other artists who sell their work",
          },
          author: { "@id": `${SITE_URL}/#artist` },
          publisher: { "@id": `${SITE_URL}/#studio` },
          offers: [
            {
              "@type": "Offer",
              name: "Free",
              price: "0",
              priceCurrency: "TZS",
            },
            {
              "@type": "Offer",
              name: "Pro (monthly)",
              price: "20000",
              priceCurrency: "TZS",
            },
            {
              "@type": "Offer",
              name: "Pro (yearly)",
              price: "200000",
              priceCurrency: "TZS",
            },
          ],
        }),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "MillerArtz",
              item: SITE_URL,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Easelbook",
              item: `${SITE_URL}/easelbook`,
            },
          ],
        }),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: t("How to use Easelbook"),
          description: t(
            "Open the app, sign up, upgrade to Pro, price a job, invoice, record payments and use the Community.",
          ),
          thumbnailUrl: absoluteUrl(`${A}/walkthrough-poster.jpg`),
          contentUrl: absoluteUrl(`${A}/easelbook-walkthrough.mp4`),
          uploadDate: "2026-11-19",
          duration: "PT1M8S",
        }),
        jsonLd(faqGraph(faqs.map((f) => ({ q: t(f.q), a: t(f.a) })))),
      ],
    };
  },
  component: EaselbookPage,
});

// What the app does, in the words people search with. Used in the page's
// structured data (featureList) and in the "Who it's for" section.
const appFeatureList = [
  "Pricing calculator for paintings, commissions and murals",
  "Quotes that turn into invoices with deposits and instalments",
  "Invoices shared as PDF, on WhatsApp or by email",
  "Payment tracking: invoiced, pending, collected and drafts",
  "Income and expense tracking",
  "Reports and analytics: revenue, expenses, net profit and profit margin, exported as PDF",
  "Prices in Tanzanian shillings and other currencies",
  "Projects and client records",
  "Public artist portfolio page",
  "Artist community for feedback and sharing work",
  "English and Kiswahili",
  "Sign in with email or Google",
];

const showcase = [
  { img: "dashboard", alt: "Your whole studio at a glance" },
  { img: "price-artwork", alt: "Know what your art is worth" },
  { img: "price-mural", alt: "Price murals wall by wall" },
  { img: "price-mural-team", alt: "Pay yourself and your team" },
  { img: "invoice", alt: "Get paid in stages" },
  { img: "record-payment", alt: "Record a payment in seconds" },
  { img: "customers", alt: "Every client, remembered" },
  { img: "portfolio", alt: "A portfolio that finds you clients" },
  { img: "community", alt: "Meet artists everywhere" },
  { img: "pro", alt: "Become a Founding Artist" },
  { img: "pro-pay", alt: "Pay your way with Lipa Namba" },
  { img: "sign-up", alt: "Start free in under a minute" },
];

const features = [
  {
    img: "screens/price-artwork",
    title: "Price any job",
    body: "Paintings by size and hours, murals by walls, days, team rates and materials. See your cost, margin and the price to quote.",
  },
  {
    img: "screens/invoice",
    title: "Quotes and invoices",
    body: "Turn a saved quote into an invoice with instalments. Share it as a PDF, on WhatsApp or by email.",
  },
  {
    img: "screens/record-payment",
    title: "Track every payment",
    body: "Record deposits as they come in. Easelbook shows what is still due and keeps withholding tax separate from cash.",
  },
  {
    img: "screens/dashboard",
    title: "Know your numbers",
    body: "What you were paid this month, what you're still owed and what's due next — plus Reports and Analytics with profit and margin, ready to export as a PDF.",
  },
  {
    img: "screens/community",
    title: "Artist community",
    body: "Share progress, ask other artists for feedback, and find questions that still need an answer.",
  },
  {
    img: "screens/customers",
    title: "Clients and portfolio",
    body: "Keep every client in one place and build a public portfolio page you can send to anyone.",
  },
];

const steps = [
  {
    img: "showcase/sign-up",
    title: "Open Easelbook",
    body: "Install it from the download section below, then tap the Easelbook icon. On a computer you can also open it in your browser.",
  },
  {
    img: "screens/sign-up",
    title: "Create your studio",
    body: "Tap Sign up with Google, or enter your name, email and a password and type the confirmation code sent to your email.",
  },
  {
    img: "screens/dashboard",
    title: "Find your way around",
    body: "The bottom bar takes you Home, to the Community, Projects, Invoices and More. The pink + button adds anything new.",
  },
  {
    img: "screens/price-artwork",
    title: "Price a job",
    body: "Tap Price a Piece. Choose Artwork or Mural, fill in the job, and save the price as a quote for your client.",
  },
  {
    img: "screens/invoice",
    title: "Invoice the client",
    body: "Open the quote and convert it to an invoice. Set the deposit and instalments, then share it.",
  },
  {
    img: "screens/record-payment",
    title: "Record payments",
    body: "When money arrives, tap Record payment. The balance updates everywhere, and the invoice is marked paid when it is settled.",
  },
  {
    img: "screens/community",
    title: "Join the Community",
    body: "Tap Ask for feedback to post a question with a photo, or share progress and finished work.",
  },
];

// Launch offer (keep in step with the app, migration 041): every Pro feature
// free until the end of 1 February 2027; artists who join before then pay
// half afterwards, for good.
const LAUNCH_OPEN = Date.now() <= Date.parse("2027-02-01T23:59:59+03:00");

const proSteps = [
  "Open the menu and tap Pro.",
  "Choose Monthly or Yearly. Founding artists (joined before 1 February 2027) pay TZS 10,000 a month or 100,000 a year; everyone else TZS 20,000 or 200,000.",
  "Pay to Equity Lipa Namba 80025069 (MILLER S. K.) from M-Pesa, Mixx by Yas, Airtel Money, HaloPesa or your bank app.",
  "Type the transaction reference from your payment SMS and tap I've paid. Pro turns on once the payment is checked — usually within a few hours.",
];

const plans = [
  {
    name: "Free",
    price: "TZS 0",
    note: "For every artist",
    items: [
      "Pricing calculator for paintings and murals",
      "Clients, income and expenses",
      "Up to 10 projects",
      "Up to 10 community posts and comments",
    ],
  },
  {
    name: "Pro",
    price: "TZS 20,000",
    note: "per month · or TZS 200,000 per year · founding artists pay half",
    items: [
      "Everything in Free",
      "Invoices and mural quotes",
      "Email invoices and reminders",
      "Public portfolio page",
      "Unlimited projects",
      "Unlimited community",
    ],
  },
];

const faqs = [
  {
    q: "What is Easelbook?",
    a: "Easelbook is a studio business app for artists, made by MillerArtz in Arusha, Tanzania. It keeps the business side of art in one place: pricing a job, quotes, invoices, payments, expenses, clients, projects and reports.",
  },
  {
    q: "Where can I download Easelbook?",
    a: "Right here on this page. There are downloads for Android, Windows and Mac, iPhone users add it from Safari, and the web app opens in any browser. One account works on all of them.",
  },
  {
    q: "How do I price a painting, commission or mural?",
    a: "Open Price a Piece and choose Artwork or Mural. For a painting, enter the size, hours and materials; for a mural, the walls, days, team rates and materials. Easelbook shows your cost, your margin and the price to quote, and saves it as a quote for your client.",
  },
  {
    q: "Can I send invoices and track payments?",
    a: "Yes. Turn a quote into an invoice with a deposit and instalments, share it as a PDF, on WhatsApp or by email, and record each payment as it arrives. Your invoices are sorted into invoiced, pending, collected and drafts, for artworks and murals separately.",
  },
  {
    q: "Does Easelbook show my profit?",
    a: "Yes. Reports and Analytics shows revenue invoiced, total expenses, net profit and profit margin, with Financial, Sales, Profitability and Operations views and a Year in art summary. You can export the report as a PDF.",
  },
  {
    q: "Is Easelbook only for painters?",
    a: "No. It was built first for painters and muralists, but anyone who sells creative work and needs to quote, invoice and keep track of money can use it.",
  },
  {
    q: "Is Easelbook free?",
    a: "Right now, completely: every Pro feature is free for everyone until 1 February 2027, and everyone who joins before then keeps Pro at half price for good - TZS 10,000 a month. After the launch the free plan stays free: it covers pricing, clients, income and expenses, up to 10 projects and up to 10 community posts and comments. Pro adds invoices, mural quotes, email, a portfolio page and unlimited projects and community.",
  },
  {
    q: "Does it work without internet?",
    a: "You can open the app and look at your work offline, and new entries are saved and sent when you are back online. Recording payments, confirming costs and sending email need a connection.",
  },
  {
    q: "When will it be on Google Play and the App Store?",
    a: "Easelbook is on its way to Google Play. Until then, Android users can install it directly from this page, and iPhone users can add it to their home screen from Safari. This page will link to the stores as soon as they are live.",
  },
  {
    q: "Is it safe to install the Android file?",
    a: "The file comes straight from MillerArtz's public release page. Android asks you to allow installs from your browser the first time — that is normal for apps installed outside the Play Store.",
  },
  {
    q: "Is it in Kiswahili?",
    a: "Yes. Easelbook works in English and Kiswahili, and prices are in Tanzanian shillings by default.",
  },
  {
    q: "Can I use my account on more than one device?",
    a: "Yes. Sign in with the same email on your phone, tablet and computer — your studio is the same everywhere.",
  },
  {
    q: "How do I delete my account?",
    a: "In the app, go to Profile → Account → Delete my account. Your data and uploaded files are removed.",
  },
];

/* ── Small pieces ────────────────────────────────────────────────────────── */

function Phone({
  img,
  alt,
  className = "",
}: {
  img: string;
  alt: string;
  className?: string;
}) {
  const shot = useShot();
  return (
    <div className={`bg-black p-2 ${className}`}>
      <img
        src={shot(img)}
        alt={alt}
        width={720}
        height={1280}
        loading="lazy"
        className="block w-full"
      />
    </div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="text-sm font-semibold text-[#af93fb]">{children}</span>
  );
}

type Option = {
  id: Device | "web";
  icon: ReactNode;
  name: string;
  detail: string;
  href: string;
  cta: string;
  download?: boolean;
  steps: string[];
};

function useOptions(): Option[] {
  const t = useT();
  return [
    STORES.play
      ? {
          id: "android",
          icon: <Smartphone className="h-6 w-6" />,
          name: t("Android"),
          detail: t("Google Play"),
          href: STORES.play,
          cta: t("Get it on Google Play"),
          steps: [t("Tap Get it on Google Play, then Install.")],
        }
      : {
          id: "android",
          icon: <Smartphone className="h-6 w-6" />,
          name: t("Android"),
          detail: t("Phones and tablets · Android 7 or newer"),
          href: FILES.android,
          cta: t("Download for Android"),
          download: true,
          steps: [
            t("Tap Download for Android."),
            t(
              "Open Easelbook.apk when it finishes — from your notifications or the Files app.",
            ),
            t(
              "If Android asks, allow installs from your browser, then tap Install.",
            ),
            t("Open Easelbook and sign up."),
          ],
        },
    STORES.appStore
      ? {
          id: "ios",
          icon: <Apple className="h-6 w-6" />,
          name: t("iPhone and iPad"),
          detail: t("App Store"),
          href: STORES.appStore,
          cta: t("Download on the App Store"),
          steps: [t("Tap Download on the App Store, then Get.")],
        }
      : {
          id: "ios",
          icon: <Apple className="h-6 w-6" />,
          name: t("iPhone and iPad"),
          detail: t("Installs from Safari — no App Store needed"),
          href: `${GET}/iphone?from=millerartz`,
          cta: t("Open in Safari"),
          steps: [
            t("Open this page in Safari and tap Open in Safari."),
            t("Tap the Share button, then Add to Home Screen."),
            t("Tap Add. Easelbook appears on your home screen like any app."),
          ],
        },
    {
      id: "windows",
      icon: <Monitor className="h-6 w-6" />,
      name: t("Windows"),
      detail: t("Windows 10 and 11"),
      href: FILES.windows,
      cta: t("Download for Windows"),
      download: true,
      steps: [
        t("Download and open Easelbook-Setup.exe."),
        t(
          "If Windows shows “Windows protected your PC”, tap More info → Run anyway.",
        ),
        t("Easelbook installs and opens. Sign in or sign up."),
      ],
    },
    {
      id: "mac",
      icon: <Laptop className="h-6 w-6" />,
      name: t("Mac"),
      detail: t("macOS 11 or newer"),
      href: FILES.mac,
      cta: t("Download for Mac"),
      download: true,
      steps: [
        t("Download and open Easelbook-mac.dmg."),
        t("Drag Easelbook into Applications."),
        t("The first time, right-click Easelbook and choose Open."),
      ],
    },
    {
      id: "web",
      icon: <Globe className="h-6 w-6" />,
      name: t("Any browser"),
      detail: t("Chrome, Edge, Safari, Firefox — nothing to install"),
      href: `${GET}/web?from=millerartz`,
      cta: t("Open the web app"),
      steps: [
        t("Open the web app and sign up."),
        t(
          "In Chrome or Edge you can choose Install app from the menu to keep it on your desktop.",
        ),
      ],
    },
  ];
}

function OptionCard({ o, primary }: { o: Option; primary: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(primary);
  useEffect(() => setOpen(primary), [primary]);
  return (
    <div
      className={`border p-5 transition ${
        primary
          ? "border-[#af93fb] bg-[#af93fb]/10"
          : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center bg-white/[0.06] text-[#af93fb]">
          {o.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg text-white">{o.name}</h3>
            {primary && (
              <span className="bg-[#af93fb] px-2 py-0.5 text-sm font-medium text-[#140e20]">
                {t("Your device")}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[#e9e6f5]/60">{o.detail}</p>
        </div>
      </div>
      <a
        href={o.href}
        {...(o.download
          ? { download: "" }
          : { target: "_blank", rel: "noopener" })}
        className={`mt-4 flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold transition ${
          primary
            ? "bg-[#af93fb] text-[#140e20] hover:bg-[#c4b1fc]"
            : "bg-white/10 text-white hover:bg-white/15"
        }`}
      >
        <Download className="h-4 w-4" />
        {o.cta}
      </a>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-3 flex w-full items-center justify-between text-left text-xs font-semibold text-[#e9e6f5]/60 hover:text-[#e9e6f5]"
        aria-expanded={open}
      >
        {t("How to install")}
        <ChevronDown
          className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ol className="mt-3 space-y-2 text-sm text-[#e9e6f5]/80">
          {o.steps.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="grid h-5 w-5 shrink-0 place-items-center bg-white/10 text-sm font-medium text-[#af93fb]">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-5 text-left font-display text-lg text-white"
      >
        {q}
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-[#af93fb] transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <p className="-mt-1 pb-5 text-[#e9e6f5]/75">{a}</p>}
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────────────────────── */

function EaselbookPage() {
  const { shots: fromServer } = Route.useLoaderData();
  const [shots, setShots] = useState<Shots>(fromServer);
  // A currency chosen on this site beats the visitor's location.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("millerartz:currency");
      if (saved) setShots(saved === "TZS" ? "tzs" : "usd");
    } catch {
      /* storage blocked: keep the location's choice */
    }
  }, []);
  return (
    <ShotsContext.Provider value={shots}>
      <EaselbookBody />
    </ShotsContext.Provider>
  );
}

function EaselbookBody() {
  const t = useT();
  const shot = useShot();
  const options = useOptions();
  const [device, setDevice] = useState<Device>("other");
  useEffect(() => setDevice(detectDevice()), []);
  const mine =
    options.find((o) => o.id === device) ??
    options.find((o) => o.id === "web")!;
  const ordered = [mine, ...options.filter((o) => o !== mine)];

  return (
    <Layout>
      <div className="bg-[#0d0d12] text-[#e9e6f5]">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-40 top-0 h-[640px] w-[640px] bg-[radial-gradient(circle,rgba(175,147,251,.22),transparent_65%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-14 md:grid-cols-[1.1fr_.9fr] md:pb-24 md:pt-20">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={`${A}/icon.svg`}
                  alt=""
                  width={56}
                  height={56}
                  className="h-14 w-14"
                />
                <Eyebrow>{t("The studio business app for artists")}</Eyebrow>
              </div>
              <h1 className="mt-7 font-display text-5xl leading-[1.02] text-white md:text-7xl">
                Easelbook
                <span className="sr-only">
                  {" "}
                  — {t("download the art business app")}
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-xl text-[#e9e6f5]/80 md:text-2xl">
                {t(
                  "Price commissions, track payments, and build your art portfolio.",
                )}
              </p>
              <p className="mt-4 max-w-xl text-[#e9e6f5]/60">
                {t(
                  "The studio and business app made by an artist, for artists — in English and Kiswahili, priced in shillings, and free to start.",
                )}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={mine.href}
                  {...(mine.download
                    ? { download: "" }
                    : { target: "_blank", rel: "noopener" })}
                  className="inline-flex items-center gap-2 bg-[#af93fb] px-6 py-3.5 font-semibold text-[#140e20] transition hover:bg-[#c4b1fc]"
                >
                  <Download className="h-5 w-5" />
                  {mine.cta}
                </a>
                <a
                  href="#download"
                  className="inline-flex items-center gap-2 border border-white/15 px-6 py-3.5 font-semibold text-white transition hover:bg-white/5"
                >
                  {t("Other devices")}
                  <ArrowDown className="h-4 w-4" />
                </a>
              </div>
              <p className="mt-5 text-sm text-[#e9e6f5]/50">
                {STORES.play
                  ? t("Available on Google Play.")
                  : t(
                      "Coming soon to Google Play and the App Store — install it directly in the meantime.",
                    )}
              </p>
            </div>
            <div className="relative mx-auto w-full max-w-[300px] md:max-w-[340px]">
              <Phone
                img="screens/dashboard"
                alt={t("Easelbook home screen")}
                className="relative z-10 rotate-[-3deg]"
              />
              <Phone
                img="screens/price-mural"
                alt={t("Pricing a mural in Easelbook")}
                className="absolute -right-24 top-16 hidden w-[78%] rotate-[6deg] opacity-80 lg:block"
              />
            </div>
          </div>
        </section>

        {/* A look inside: the app's own showcase images, so the screens are
            familiar once it's installed. */}
        <section
          className="border-t border-white/15 py-14 md:py-20"
          aria-label={t("A look inside Easelbook")}
        >
          <div className="mx-auto max-w-6xl px-6">
            <Eyebrow>{t("A look inside")}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
              {t("What you'll see when you open it")}
            </h2>
          </div>
          <ul className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 [scrollbar-width:thin] md:gap-6 lg:px-[max(1.5rem,calc((100vw_-_72rem)/2_+_1.5rem))]">
            {showcase.map((n) => (
              <li
                key={n.img}
                className="w-[62vw] max-w-[260px] shrink-0 snap-start"
              >
                <img
                  src={shot(`showcase/${n.img}`)}
                  alt={t(n.alt)}
                  width={720}
                  height={1280}
                  loading="lazy"
                  className="w-full rounded-3xl"
                />
              </li>
            ))}
          </ul>
        </section>

        {/* Who it's for — plain words for people searching for an art business app */}
        <section
          className="border-t border-white/15 py-16 md:py-20"
          id="what-is-easelbook"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-6 md:grid-cols-[.9fr_1.1fr] md:gap-16">
            <div>
              <Eyebrow>{t("The art business app")}</Eyebrow>
              <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
                {t("Projects, quotes, invoices and money — in one place.")}
              </h2>
              <p className="mt-5 text-[#e9e6f5]/75">
                {t(
                  "Easelbook handles the business and logistics of being an artist: what to charge, what the client owes, what you spent and what you kept. It is for painters, muralists and every artist who sells their work — and for the people who manage a studio's money.",
                )}
              </p>
              <img
                src={`${A}/easelbook-banner.webp`}
                alt={t(
                  "Easelbook — the studio business app for artists. Projects, quotes, invoices and money in one place.",
                )}
                width={1024}
                height={500}
                loading="lazy"
                className="mt-8 w-full rounded-2xl"
              />
            </div>
            <ul className="grid content-start gap-3 sm:grid-cols-2">
              {appFeatureList.map((f) => (
                <li
                  key={f}
                  className="flex gap-3 border border-white/10 bg-white/[0.03] p-4 text-sm text-[#e9e6f5]/85"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#af93fb]" />
                  {t(f)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Video */}
        <section
          className="border-y border-white/15 bg-[#131318] py-16 md:py-24"
          id="video"
        >
          <div className="mx-auto max-w-5xl px-6 text-center">
            <Eyebrow>{t("Watch")}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
              {t("Easelbook in one minute")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-[#e9e6f5]/70">
              {t(
                "How to open the app, sign up, upgrade to Pro, price a job, send an invoice, record payments and use the Community.",
              )}
            </p>
            <div className="mt-10 overflow-hidden">
              <video
                controls
                playsInline
                preload="metadata"
                poster={`${A}/walkthrough-poster.jpg`}
                className="block aspect-video w-full bg-black"
              >
                <source
                  src={`${A}/easelbook-walkthrough.mp4`}
                  type="video/mp4"
                />
              </video>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <Eyebrow>{t("What it does")}</Eyebrow>
            <h2 className="mt-4 max-w-2xl font-display text-3xl text-white md:text-5xl">
              {t("Everything between the brush and the bank.")}
            </h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <article
                  key={f.title}
                  className="overflow-hidden border border-white/10 bg-white/[0.03]"
                >
                  <div className="h-56 overflow-hidden bg-gradient-to-b from-[#1d1a2b] to-[#0d0d12] px-10 pt-6">
                    <img
                      src={shot(f.img)}
                      alt={t(f.title)}
                      loading="lazy"
                      width={720}
                      height={1280}
                      className="w-full rounded-t-2xl"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="font-display text-xl text-white">
                      {t(f.title)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#e9e6f5]/70">
                      {t(f.body)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-8 text-sm text-[#e9e6f5]/70">
              {t("Want to try the numbers first?")}{" "}
              <Link
                to="/tools/commission-price-calculator"
                className="text-[#af93fb] underline underline-offset-4"
              >
                {t("Commission price calculator")}
              </Link>
              {" · "}
              <Link
                to="/tools/mural-price-calculator"
                className="text-[#af93fb] underline underline-offset-4"
              >
                {t("Mural price calculator")}
              </Link>
              {" · "}
              <Link
                to="/tools"
                hash="guides"
                className="text-[#af93fb] underline underline-offset-4"
              >
                {t("Guides")}
              </Link>
            </p>
            <p className="mt-8 flex items-center gap-2 text-sm text-[#e9e6f5]/60">
              <WifiOff className="h-4 w-4 text-[#af93fb]" />
              {t(
                "Works offline for viewing and notes; payments and email need internet.",
              )}
            </p>
          </div>
        </section>

        {/* Download */}
        <section
          id="download"
          className="scroll-mt-24 border-y border-white/15 bg-[#131318] py-16 md:py-24"
        >
          <div className="mx-auto max-w-6xl px-6">
            <Eyebrow>{t("Download")}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
              {t("Get Easelbook on any device")}
            </h2>
            <p className="mt-4 max-w-2xl text-[#e9e6f5]/70">
              {t(
                "One account works everywhere — sign in with the same email on your phone, tablet and computer.",
              )}
            </p>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {ordered.map((o) => (
                <OptionCard key={o.id} o={o} primary={o === mine} />
              ))}
            </div>
          </div>
        </section>

        {/* How to use */}
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <Eyebrow>{t("How to use it")}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
              {t("From first tap to first payment")}
            </h2>
            <ol className="mt-14 space-y-16 md:space-y-24">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className={`grid items-center gap-8 md:grid-cols-2 md:gap-16 ${i % 2 ? "md:[&>div:first-child]:order-2" : ""}`}
                >
                  <div className="mx-auto w-full max-w-[250px]">
                    <Phone img={s.img} alt={t(s.title)} />
                  </div>
                  <div>
                    <span className="font-display text-6xl text-[#af93fb]/30">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-2 font-display text-2xl text-white md:text-3xl">
                      {t(s.title)}
                    </h3>
                    <p className="mt-3 max-w-md text-lg text-[#e9e6f5]/75">
                      {t(s.body)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Plans and upgrading */}
        <section
          className="border-y border-white/15 bg-[#131318] py-16 md:py-24"
          id="pro"
        >
          <div className="mx-auto max-w-6xl px-6">
            <Eyebrow>{t("Plans")}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
              {t("Free to start. Pro when you're ready.")}
            </h2>
            {LAUNCH_OPEN && (
              <div className="mt-8 border border-[#af93fb] bg-[#af93fb]/10 p-6">
                <p className="font-display text-xl text-white md:text-2xl">
                  {t(
                    "Launch offer: every Pro feature is free until 1 February 2027.",
                  )}
                </p>
                <p className="mt-2 text-[#e9e6f5]/80">
                  {t(
                    "Join before then and you're a founding artist: Pro stays half price for you, for good - TZS 10,000 a month or 100,000 a year.",
                  )}
                </p>
              </div>
            )}
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className={`border p-7 ${p.name === "Pro" ? "border-[#af93fb] bg-[#af93fb]/[0.07]" : "border-white/10 bg-white/[0.03]"}`}
                >
                  <h3 className="font-display text-2xl text-white">
                    {t(p.name)}
                  </h3>
                  <p className="mt-3 font-display text-4xl text-[#af93fb]">
                    {p.price}
                  </p>
                  <p className="mt-1 text-sm text-[#e9e6f5]/60">{t(p.note)}</p>
                  <ul className="mt-6 space-y-3">
                    {p.items.map((it) => (
                      <li key={it} className="flex gap-3 text-[#e9e6f5]/85">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#af93fb]" />
                        {t(it)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-12 grid items-center gap-10 md:grid-cols-[1fr_260px]">
              <div>
                <h3 className="font-display text-2xl text-white">
                  {t("How to upgrade to Pro")}
                </h3>
                {LAUNCH_OPEN && (
                  <p className="mt-3 text-[#e9e6f5]/75">
                    {t(
                      "Until 1 February 2027 Pro is free for everyone - there's nothing to pay. After that:",
                    )}
                  </p>
                )}
                <ol className="mt-5 space-y-4">
                  {proSteps.map((s, i) => (
                    <li key={s} className="flex gap-4 text-[#e9e6f5]/85">
                      <span className="grid h-8 w-8 shrink-0 place-items-center bg-[#af93fb] font-medium text-[#140e20]">
                        {i + 1}
                      </span>
                      <span className="pt-1">{t(s)}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="mx-auto w-full max-w-[240px]">
                <Phone
                  img="screens/pro-pay"
                  alt={t("Paying for Easelbook Pro")}
                />
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-3xl px-6">
            <Eyebrow>{t("Questions")}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl text-white md:text-5xl">
              {t("Good to know")}
            </h2>
            <div className="mt-8 border-t border-white/10">
              {faqs.map((f) => (
                <Faq key={f.q} q={t(f.q)} a={t(f.a)} />
              ))}
            </div>
          </div>
        </section>

        {/* Closing call */}
        <section className="pb-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="bg-gradient-to-br from-[#1d1a2b] to-[#0d0d12] p-10 text-center md:p-14">
              <img
                src={`${A}/icon.svg`}
                alt=""
                width={72}
                height={72}
                className="mx-auto h-18 w-18"
              />
              <h2 className="mt-6 font-display text-3xl text-white md:text-4xl">
                {t("Run your studio like a business.")}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[#e9e6f5]/70">
                {t("Free for every artist. Install it in a minute.")}
              </p>
              <a
                href={mine.href}
                {...(mine.download
                  ? { download: "" }
                  : { target: "_blank", rel: "noopener" })}
                className="mt-8 inline-flex items-center gap-2 bg-[#af93fb] px-7 py-3.5 font-semibold text-[#140e20] transition hover:bg-[#c4b1fc]"
              >
                <Download className="h-5 w-5" />
                {mine.cta}
              </a>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
