import {
  FirstLessons,
  tint,
  action,
  ink,
  phone,
  quietLink,
  sizesOf,
  sectionTitle,
} from "@/components/site/EaselbookLessons";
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
  Download,
  Globe,
  Laptop,
  Monitor,
  Smartphone,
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
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * Easelbook — the studio and business app for artists, made by MillerArtz.
 *
 * The page wears the app's own colours (ink and violet) rather than the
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
const LAUNCH_ENDS = Date.parse("2027-02-01T23:59:59+03:00");

const visitor = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ shots: Shots; launch: boolean }> => {
    const country = (
      getRequestHeader("x-vercel-ip-country") ?? ""
    ).toUpperCase();
    // Unknown (local preview, privacy relays): the studio's home currency.
    return {
      shots: country === "" || country === "TZ" ? "tzs" : "usd",
      // Asked at each visit, so page, questions and Google say the same.
      launch: Date.now() <= LAUNCH_ENDS,
    };
  },
);

const ShotsContext = createContext<Shots>("tzs");

/** The Kiswahili pictures are in shillings. */
const folderOf = (lang: string, shots: Shots) => (lang === "sw" ? "sw" : shots);
function useShot() {
  const currency = useContext(ShotsContext);
  const lang = useLang();
  return (name: string) =>
    `${A}/shots/${folderOf(lang, currency)}/${name}.webp`;
}
export const Route = createFileRoute("/easelbook")({
  loader: () => visitor(),
  head: ({ matches, loaderData }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    const title = t(
      "Easelbook — Art Business App for Artists: Price, Invoice & Get Paid | Free Download",
    );
    const description = t(
      "Price art, manage projects and murals, send quotes and invoices, share progress privately and publish your portfolio with Easelbook. Free to start in English and Kiswahili.",
    );
    return {
      meta: [
        {
          name: "keywords",
          content: t(
            "Easelbook, art pricing, mural projects, quotes, invoices, payments, studio planner, client approval, Spark, artist journal, portfolio, artist community",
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

          featureList: appFeatureList.map((line) => t(line)),
          screenshot: ["home", "invoices", ...features.map(([key]) => key)].map(
            (key) =>
              absoluteUrl(
                `${A}/shots/${folderOf(lang, loaderData?.shots ?? "tzs")}/${key}.webp`,
              ),
          ),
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
              price: "25000",
              priceCurrency: "TZS",
            },
            {
              "@type": "Offer",
              name: "Pro (yearly)",
              price: "250000",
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
        jsonLd(
          faqGraph(
            faqs.map((f) => ({
              q: t(f.q),
              a: t(answerOf(f, loaderData?.launch ?? false)),
            })),
          ),
        ),
      ],
    };
  },
  component: EaselbookPage,
});

const features: [
  id: string,
  title: string,
  line: string,
  group: keyof typeof tint,
][] = [
  [
    "price",
    "Know what to charge",
    "Count your time, materials and profit, then save a quote.",
    "start",
  ],
  [
    "invoice",
    "Get paid",
    "Turn a quote into an invoice and track deposits, instalments and the balance.",
    "money",
  ],
  [
    "mural",
    "Run projects and murals",
    "Keep photos and progress together for each project, right down to each wall.",
    "create",
  ],
  [
    "client-link",
    "Keep clients informed",
    "Send a private link so your client can see progress and approve the work without an account.",
    "clients",
  ],
  [
    "spark",
    "Find ideas and keep them",
    "Explore ideas with Spark, write in your journal and search your notes.",
    "create",
  ],
  [
    "portfolio",
    "Show your work",
    "Keep finished works in the Collection, publish your portfolio and share with the community.",
    "start",
  ],
];
const extras = [
  "Planner with likely dates and a calendar",
  "Materials in stock",
  "Expenses and reports",
  "Receipts and delivery notes",
  "Several currencies",
  "Light and dark modes",
  "Larger text",
  "English and Kiswahili",
  "Works offline",
  "Backup and Recently deleted",
];
const appFeatureList = [...features.map(([, , line]) => line), ...extras];
const looks = [
  [
    "studio",
    "Easelbook Studio",
    "Free",
    "Your artwork first, the money close by",
  ],
  ["spectrum", "Creative Spectrum", "Free", "Every thing on its own colour"],
  ["minimal", "Studio Minimal", "Free", "Quiet and clear, with short rows"],
  ["modern", "Modern Professional", "Pro", "Figures first, for a busy studio"],
  ["gallery", "Gallery Luxe", "Pro", "Like your work on a gallery wall"],
  ["soft", "Soft Contemporary", "Pro", "Your week first, gently"],
];
const band = "mx-auto max-w-6xl px-5 py-16 md:py-24";
function Looks() {
  const t = useT();
  const lang = useLang();
  const [selected, select] = useState(1);
  // Until the page is alive the choices would do nothing.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [dark, setDark] = useState(false);
  const [key, name, , line] = looks[selected];
  const mode = dark ? "Dark" : "Light";
  return (
    <section className="bg-[#131318]">
      <div className={band + " grid items-center gap-10 md:grid-cols-2"}>
        <div>
          <h2 className={sectionTitle} id="looks">
            {t("Explore six new looks")}
          </h2>
          <p className="mt-4 text-[#c7c5d4]">
            {t(
              "Each look has two or more Home layouts, and four earlier looks are still there.",
            )}
          </p>
          <fieldset
            aria-labelledby="looks"
            className="my-6 grid min-w-0 grid-cols-2 gap-2 md:grid-cols-1 md:gap-1"
          >
            {looks.map(([id, label, plan], i) => (
              <label
                key={id}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 leading-tight has-[:focus-visible]:outline-2 md:min-h-12 ${selected === i ? "bg-[#352c4e] text-white ring-2 ring-[#af93fb] md:ring-0" : "bg-white/5 hover:bg-white/10 md:bg-transparent"}`}
              >
                <input
                  className="peer sr-only"
                  type="radio"
                  name="look"
                  disabled={!ready}
                  checked={selected === i}
                  onChange={() => select(i)}
                />
                <span className="hidden size-4 shrink-0 rounded-full border border-[#af93fb] peer-checked:border-4 peer-checked:bg-white md:block" />
                <span className="grid grow md:flex md:items-center">
                  <strong>{t(label)}</strong>
                  <span className="text-sm text-[#cfbeff] md:ml-auto">
                    {t(plan)}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            role="switch"
            aria-label={t("Dark")}
            aria-checked={dark}
            disabled={!ready}
            onClick={() => setDark(!dark)}
            className="flex min-h-12 items-center gap-3 font-semibold"
          >
            {t("Light")}
            <span className="flex w-12 rounded-full bg-[#af93fb] p-1">
              <span
                className={`size-5 rounded-full bg-[#140e20] motion-safe:transition-transform ${dark ? "translate-x-5" : ""}`}
              />
            </span>
            {t("Dark")}
          </button>
          <noscript>
            <p className="mt-4">{t("See each look:")}</p>
            <ul className="flex flex-wrap gap-x-5">
              {looks.map(([id, label]) => (
                <li key={id} className="flex items-center gap-3">
                  {t(label)}
                  {["light", "dark"].map((mode) => (
                    <a
                      key={mode}
                      className={quietLink}
                      href={`${A}/looks/${lang === "sw" ? "sw" : "en"}/${id}-${mode}.webp`}
                    >
                      {t(mode === "dark" ? "Dark" : "Light")}
                    </a>
                  ))}
                </li>
              ))}
            </ul>
          </noscript>
        </div>
        <figure className="text-center">
          <img
            key={key + mode}
            {...sizesOf(
              `${A}/looks/${lang === "sw" ? "sw" : "en"}/${key}-${mode.toLowerCase()}.webp`,
              "300px",
            )}
            width={780}
            height={1688}
            loading="lazy"
            decoding="async"
            className={
              phone + " mx-auto motion-safe:animate-[fade-in_220ms_ease-out]"
            }
            alt={t(name) + " · " + t(mode)}
          />
          <figcaption aria-live="polite" className="mt-5 grid text-[#d5c9fa]">
            {looks.map(([id, , , caption]) => (
              <span
                key={id}
                aria-hidden={caption !== line}
                className={`col-start-1 row-start-1 ${caption === line ? "" : "invisible"}`}
              >
                {t(caption)}
              </span>
            ))}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

const proSteps = [
  "Tap More and choose Pro.",
  "Choose Monthly or Yearly. Founding artists (joined by 1 February 2027) pay TZS 10,000 a month or 100,000 a year; everyone else TZS 25,000 or 250,000.",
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
      "Clients, income, expenses and reports",
      "Up to 10 projects",
      "Spark ideas, journal, planner and goals",
      "The artist community",
      "Five looks, light and dark",
    ],
  },
  {
    name: "Pro",
    price: "TZS 25,000",
    note: "per month · or TZS 250,000 per year · founding artists pay 60% less",
    items: [
      "Everything in Free",
      "Invoices, payments and mural quotes",
      "Email invoices and reminders",
      "Public portfolio page",
      "Unlimited projects",
      "Likely finish dates in the planner",
      "All ten looks",
    ],
  },
];

const answerOf = (f: { a: string; later?: string }, launch: boolean) =>
  launch ? f.a : (f.later ?? f.a);
const faqs = [
  { q: "Can my client see the progress?", a: features[3][2] },
  {
    q: "Can I change how it looks?",
    a: "Yes. Choose a look, switch between light and dark and pick a Home layout.",
  },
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
    a: "Tap Price artwork on Home and choose Artwork or Mural. For a painting, enter your materials, hours and how hard it is; for a mural, the walls, days, team rates and materials. Easelbook shows your cost, your margin and the price to quote, and saves it as a quote for your client.",
  },
  {
    q: "Can I send invoices and track payments?",
    a: "Yes. Write an invoice or turn a quote into one, share it as a PDF, on WhatsApp or by email, and record each payment as it arrives: a deposit, an instalment or the balance. Easelbook shows what is paid, what is late and what is still owed.",
  },
  {
    q: "Does Easelbook show my profit?",
    a: "Yes. Reports show what you invoiced, what you spent, your profit and your profit margin for a month, a year or any dates you choose. Tap a figure to see what it is made of, and export the report as a PDF.",
  },
  {
    q: "Is Easelbook only for painters?",
    a: "No. It was built first for painters and muralists, but anyone who sells creative work and needs to quote, invoice and keep track of money can use it.",
  },
  {
    q: "Is Easelbook free?",
    a: "Right now, completely: every Pro feature is free for everyone until the end of 1 February 2027 (Tanzania time), and everyone who joins by then keeps Pro at 60% off for good - TZS 10,000 a month. After the launch the free plan stays free: it covers pricing, clients, income, expenses and reports, up to 10 projects, Spark, the planner and the community. Pro adds invoices and payments, mural quotes, email, a public portfolio page, unlimited projects and every look.",
    later:
      "Everyone who joined by 1 February 2027 keeps Pro at 60% off for good - TZS 10,000 a month. The free plan stays free: it covers pricing, clients, income, expenses and reports, up to 10 projects, Spark, the planner and the community. Pro adds invoices and payments, mural quotes, email, a public portfolio page, unlimited projects and every look.",
  },
  {
    q: "Does it work without internet?",
    a: "You can open the app and look at your work offline, and new entries are saved and sent when you are back online. Recording payments, confirming costs and sending email need a connection.",
  },
  {
    q: "When will it be on Google Play and the App Store?",
    a: "There is no confirmed date. Install directly on Android or add Easelbook from Safari on iPhone.",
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
            t(
              "Open this page in Safari and tap Open in Safari. Easelbook itself opens.",
            ),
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

function OptionCard({
  o,
  primary,
  yours,
}: {
  o: Option;
  primary: boolean;
  yours: boolean;
}) {
  const t = useT();
  return (
    <div
      className={`rounded-3xl border p-5 transition ${
        primary
          ? "border-[#af93fb] bg-[#af93fb]/10"
          : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="flex items-start gap-4">
        <span className="grid rounded-full h-12 w-12 shrink-0 place-items-center bg-white/[0.06] text-[#af93fb]">
          {o.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg text-white">{o.name}</h3>
            {yours && (
              <span className="rounded-full bg-[#af93fb] px-2 py-0.5 text-sm font-medium text-[#140e20]">
                {t("Your device")}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[#e9e6f5]/80">{o.detail}</p>
        </div>
      </div>
      <a
        href={o.href}
        {...(o.download
          ? { download: "" }
          : { target: "_blank", rel: "noopener" })}
        className={`mt-4 flex rounded-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold transition ${
          primary
            ? "bg-[#af93fb] text-[#140e20] hover:bg-[#c4b1fc]"
            : "bg-white/10 text-white hover:bg-white/15"
        }`}
      >
        <Download className="h-4 w-4" />
        {o.cta}
      </a>

      <details open={primary}>
        <summary className="mt-3 cursor-pointer py-3 text-sm font-semibold marker:text-[#af93fb]">
          {t("How to install")}
        </summary>
        <ol className="mt-3 space-y-2 text-sm text-[#e9e6f5]/80">
          {o.steps.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="grid rounded-full h-5 w-5 shrink-0 place-items-center bg-white/10 text-sm font-medium text-[#af93fb]">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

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
  const { launch } = Route.useLoaderData();
  const shot = useShot();
  const options = useOptions();
  const [device, setDevice] = useState<Device>();
  useEffect(() => setDevice(detectDevice()), []);
  const mine =
    options.find((o) => o.id === device) ??
    options.find((o) => o.id === "web")!;
  const ordered = [mine, ...options.filter((o) => o !== mine)];

  return (
    <Layout>
      <div className={ink}>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-10 md:grid-cols-2 md:py-16">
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
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={mine.href}
                {...(mine.download
                  ? { download: "" }
                  : { target: "_blank", rel: "noopener" })}
                className="inline-flex rounded-full items-center gap-2 bg-[#af93fb] px-6 py-3.5 font-semibold text-[#140e20] transition hover:bg-[#c4b1fc]"
              >
                <Download className="h-5 w-5" />
                {mine.cta}
              </a>

              <Link className={quietLink + " px-2"} to="/easelbook/learn">
                {t("See the tutorials")}
              </Link>
            </div>
            <a href="#download" className={quietLink + " mt-2 gap-2 text-sm"}>
              {t("Other devices")}
              <ArrowDown size={16} />
            </a>
          </div>
          <div className="relative mx-auto w-full max-w-[390px]">
            <img
              className={
                phone +
                " absolute right-3 top-10 hidden w-[52%] rotate-6 md:block"
              }
              {...sizesOf(shot("invoices"), "200px")}
              alt={t("Invoices")}
              width={780}
              height={1688}
              loading="lazy"
              decoding="async"
            />
            <img
              className={
                phone + " relative mx-auto md:ml-4 md:w-[62%] md:-rotate-3"
              }
              {...sizesOf(shot("home"), "(min-width: 768px) 240px, 320px")}
              alt={t("Easelbook home screen")}
              width={780}
              height={1688}
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </section>
        <Looks />
        <section id="what-is-easelbook" className={band + " scroll-mt-24"}>
          <h2 className={sectionTitle}>{t("What is Easelbook?")}</h2>
          <p className="my-6 max-w-2xl text-lg text-[#c7c5d4]">
            {t(
              "The studio and business app made by an artist, for artists — in English and Kiswahili, priced in shillings, and free to start.",
            )}
          </p>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map(([id, title, line, group]) => (
              <article
                className="flex flex-col overflow-hidden rounded-3xl bg-[#191921]"
                key={id}
              >
                <div
                  className={`${tint[group].ground} flex h-72 justify-center overflow-hidden pt-7 md:h-80`}
                >
                  <div className="h-full w-56 overflow-hidden rounded-t-[1.7rem] border-[6px] border-b-0 border-[#0d0d12] bg-[#0d0d12] shadow-2xl">
                    <img
                      className="h-auto w-full"
                      {...sizesOf(shot(id), "212px")}
                      alt={"Easelbook · " + t(title)}
                      width={780}
                      height={1688}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-2xl text-white">
                    {t(title)}
                  </h3>
                  <p className="mt-2 leading-relaxed text-[#c7c5d4]">
                    {t(line)}
                  </p>
                </div>
              </article>
            ))}
          </div>
          <h3 className="mb-5 mt-12 font-display text-2xl">
            {t("Also inside")}
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {extras.map((item) => (
              <li key={item} className="flex gap-3">
                <Check className="size-5 shrink-0 text-[#af93fb]" />
                {t(item)}
              </li>
            ))}
          </ul>
        </section>
        <section
          id="video"
          className={band + " scroll-mt-24 border-t border-white/15"}
        >
          <h2 className={sectionTitle}>{t("Learn it in minutes")}</h2>
          <FirstLessons />
          <Link className={action} to="/easelbook/learn">
            {t("All tutorials")}
          </Link>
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
                <OptionCard
                  key={o.id}
                  o={o}
                  primary={o === mine}
                  yours={o.id === device}
                />
              ))}
            </div>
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
            {launch && (
              <div className="mt-8 rounded-3xl border border-[#af93fb] bg-[#af93fb]/10 p-6">
                <p className="font-display text-xl text-white md:text-2xl">
                  {t(
                    "Launch offer: every Pro feature is free until 1 February 2027.",
                  )}
                </p>
                <p className="mt-2 text-[#e9e6f5]/80">
                  {t(
                    "Join by then and you're a founding artist: Pro stays 60% off for you, for good - TZS 10,000 a month or 100,000 a year.",
                  )}
                </p>
              </div>
            )}
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className={`rounded-3xl border p-7 ${p.name === "Pro" ? "border-[#af93fb] bg-[#af93fb]/[0.07]" : "border-white/10 bg-white/[0.03]"}`}
                >
                  <h3 className="font-display text-2xl text-white">
                    {t(p.name)}
                  </h3>
                  <p className="mt-3 font-display text-4xl text-[#af93fb]">
                    {p.price}
                  </p>
                  <p className="mt-1 text-sm text-[#e9e6f5]/80">{t(p.note)}</p>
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
            <div className="mt-12 max-w-3xl">
              <div>
                <h3 className="font-display text-2xl text-white">
                  {t("How to upgrade to Pro")}
                </h3>
                {launch && (
                  <p className="mt-3 text-[#e9e6f5]/75">
                    {t(
                      "Until 1 February 2027 Pro is free for everyone - there's nothing to pay. After that:",
                    )}
                  </p>
                )}
                <ol className="mt-5 space-y-4">
                  {proSteps.map((s, i) => (
                    <li key={s} className="flex gap-4 text-[#e9e6f5]/85">
                      <span className="grid rounded-full h-8 w-8 shrink-0 place-items-center bg-[#af93fb] font-medium text-[#140e20]">
                        {i + 1}
                      </span>
                      <span className="pt-1">{t(s)}</span>
                    </li>
                  ))}
                </ol>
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
                <details key={f.q} className="border-b border-white/15">
                  <summary className="cursor-pointer py-5 font-display text-lg text-white marker:text-[#af93fb]">
                    {t(f.q)}
                  </summary>
                  <p className="pb-5 leading-relaxed text-[#c7c5d4]">
                    {t(answerOf(f, launch))}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call */}
        <section className="pb-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="rounded-3xl bg-[#191921] p-6 text-center md:p-14">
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
                className="mt-8 inline-flex rounded-full items-center gap-2 bg-[#af93fb] px-7 py-3.5 font-semibold text-[#140e20] transition hover:bg-[#c4b1fc]"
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
