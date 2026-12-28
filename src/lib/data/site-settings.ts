import { createServerFn } from "@tanstack/react-start";
import { BASE_CURRENCY, DEFAULT_BUDGET_BANDS, DEFAULT_RATES } from "../currency";
import { coordsFromMapsUrl, formatCoords, isGoogleMapsUrl, pinUrl } from "../map";
import { requireAdmin } from "./admin-session";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";

/** Editable-without-a-deploy site details. Keys are fixed; values are yours. */
export const SETTING_KEYS = [
  "instagram_url",
  "facebook_url",
  "tiktok_url",
  "youtube_url",
  "whatsapp_number",
  /** Inbox that receives enquiry alerts — see SETTING_DEFAULTS. */
  "alert_email",
  /** How to pay for a piece, shown under every "Buy this piece" button. */
  "payment_mobile",
  "payment_lipa_bank",
  "payment_lipa_namba",
  "payment_lipa_name",
  "paypal_name",
  /** Optional PayPal.me (or similar) link; the name is shown either way. */
  "paypal_link",
  "email",
  "phone_primary",
  "phone_secondary",
  "location",
  /** Google Maps share link to the studio, as pasted by the owner. */
  "map_url",
  /** "lat,lng" resolved from map_url when it is saved. Pages read this. */
  "map_coords",
  /** The studio's Google Business Profile, for the "sameAs" identity signal
   *  and the link under the map. */
  "google_profile_url",
  /** The profile's "Ask for reviews" short link — the one that opens the
   *  review box directly, not the profile page. */
  "google_review_url",
  /** Currency a first-time visitor sees prices in. */
  "display_currency",
  /** JSON: shillings per unit of each foreign currency, e.g. {"USD":2645.5}. */
  "currency_rates",
  /** When the owner last set the rates — shown in the Studio and beside
   *  converted prices, so nobody mistakes an old rate for today's. */
  "rates_updated",
  /** Comma-separated upper bounds, in shillings, for the enquiry budget field. */
  "budget_bands",
  /** Comma-separated artwork ids shown in the home hero bouquet, in order
   *  from the left petal round to the right. */
  "hero_collage_ids",
  /** Comma-separated artwork ids for the phone/tablet hero, which is a
   *  cross-fading stack rather than a bouquet and so is chosen separately. */
  "hero_mobile_ids",
  /** Home page: the sections below the opening, in order, comma-separated.
   *  A section left out of the list is hidden. See HOME_SECTIONS. */
  "home_sections",
  /** Home page: the artwork the page opens on (an artwork id). Empty means
   *  Silenced, whose photograph ships with the site. */
  "home_hero_id",
  /** Home page: the opening headline and paragraph, per language. Empty
   *  means the studio's default wording. */
  "home_hero_title",
  "home_hero_text",
  "home_hero_title_sw",
  "home_hero_text_sw",
  /** Home page: "Selected works", comma-separated artwork ids in order.
   *  Empty means pieces for sale, then featured, chosen automatically. */
  "home_selected_ids",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];
export type SiteSettings = Record<SettingKey, string>;

/** Used until the artist saves their own values — and as the fallback if the
 *  database is briefly unreachable, so the footer never renders empty. */
export const SETTING_DEFAULTS: SiteSettings = {
  instagram_url: "",
  facebook_url: "",
  tiktok_url: "",
  youtube_url: "",
  // The number buyers message from "Buy this piece" (2026-09-19).
  whatsapp_number: "255793730227",
  payment_mobile: "+255 793 730 227",
  payment_lipa_bank: "Equity Bank",
  payment_lipa_namba: "80025069",
  payment_lipa_name: "MILLER S.K.",
  paypal_name: "Miller Kitumi",
  paypal_link: "",
  // The address shown to visitors (Zoho mailbox on the domain, 2026-09-23).
  // The live value is the Email field in the Studio (Contact & social).
  email: "millar@millerartz.com",
  // Where enquiry alerts are sent. Deliberately separate from the public
  // address: Resend's shared test sender can only deliver to the Resend
  // account's own mailbox, so alerts would vanish if they simply followed the
  // address on the site. Change this once millerartz.com is verified in Resend.
  // Empty here on purpose: these defaults are imported by the footer and home
  // page, so anything written here ships in the browser bundle. The real
  // fallback lives only inside server code (getPrivateSettings below and
  // enquiry-alerts.ts), which the build removes from the browser.
  alert_email: "",
  phone_primary: "+255 616 110 100",
  phone_secondary: "+255 754 300 543",
  location: "Arusha, Tanzania — visits by appointment.",
  // The studio in Arusha, from the owner's share link.
  map_url: "https://maps.app.goo.gl/9mpr5uzms4CnQDMX7",
  map_coords: "-3.311128,36.639965",
  // From the owner's verified Business Profile.
  google_profile_url: "https://g.page/r/CSC8V1xeWiogEBM",
  google_review_url: "https://g.page/r/CSC8V1xeWiogEBM/review",
  display_currency: BASE_CURRENCY,
  currency_rates: JSON.stringify(DEFAULT_RATES),
  rates_updated: "2026-09-17",
  budget_bands: DEFAULT_BUDGET_BANDS.join(","),
  hero_collage_ids: "",
  hero_mobile_ids: "",
  home_sections: "",
  home_hero_id: "",
  home_hero_title: "",
  home_hero_text: "",
  home_hero_title_sw: "",
  home_hero_text_sw: "",
  home_selected_ids: "",
};

/** The home page's sections below the opening, in their default order. The
 *  Studio can reorder them and switch any of them off. */
export const HOME_SECTIONS = [
  { key: "closeup", label: "Up close (detail of the opening piece)" },
  { key: "selected", label: "Selected works" },
  { key: "studio", label: "In the Studio (works in progress)" },
  { key: "collections", label: "Collections" },
  { key: "murals", label: "Murals" },
  { key: "disciplines", label: "Beyond the canvas — the five departments" },
  { key: "artist", label: "Meet the artist" },
  { key: "journal", label: "From the journal" },
  { key: "tools", label: "For artists — pricing tools, guides and Easelbook" },
  { key: "circle", label: "Collector's Circle" },
  { key: "commission", label: "Commission a piece" },
] as const;
export type HomeSectionKey = (typeof HOME_SECTIONS)[number]["key"];

/** The saved order, or the default when nothing is saved. Unknown keys are
 *  dropped, so a renamed section can never break the page. "none" saves an
 *  intentionally empty list. */
export function homeSectionOrder(saved: string | undefined): HomeSectionKey[] {
  const known = HOME_SECTIONS.map((s) => s.key) as string[];
  if (!saved || !saved.trim()) return known as HomeSectionKey[];
  const list = saved
    .split(",")
    .map((s) => s.trim())
    .filter((k) => known.includes(k)) as HomeSectionKey[];
  return [...new Set(list)];
}

/** How many pieces the hero bouquet holds. */
export const HERO_COLLAGE_SLOTS = 5;
/** How many slides the phone/tablet hero cycles through. */
export const HERO_MOBILE_SLOTS = 5;

/**
 * Settings that must never be sent to a browser. The alert inbox is the
 * artist's own mailbox, not a published contact address, and the root loader
 * ships everything it returns into the page for the footer to use.
 */
export const PRIVATE_SETTING_KEYS = ["alert_email"] as const satisfies readonly SettingKey[];

export const getSiteSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteSettings> => {
    // Private keys are blanked on every path — including this one, which
    // previews without database variables take, or the default alert inbox
    // would be sent to the browser.
    const publicDefaults = () => {
      const s = { ...SETTING_DEFAULTS };
      for (const key of PRIVATE_SETTING_KEYS) s[key] = "";
      return s;
    };
    if (!isSupabaseConfigured()) return publicDefaults();
    // Private rows (login attempt records) share this table; leave them out.
    const { data, error } = await getSupabaseAdmin()
      .from("site_settings")
      .select("*")
      .not("key", "like", "login_guard:%");
    if (error) {
      console.error("getSiteSettings failed:", error.message);
      return publicDefaults();
    }
    const settings = { ...SETTING_DEFAULTS };
    for (const row of (data ?? []) as { key: string; value: string }[]) {
      if ((SETTING_KEYS as readonly string[]).includes(row.key)) {
        settings[row.key as SettingKey] = row.value;
      }
    }
    for (const key of PRIVATE_SETTING_KEYS) settings[key] = "";
    return settings;
  },
);

export const updateSiteSettings = createServerFn({ method: "POST" })
  .validator((input: Partial<SiteSettings>) => input)
  .handler(async ({ data }) => {
    await requireAdmin();
    // A map link is saved together with the coordinates it points to, found
    // here once rather than on every page view. A link that can't be read is
    // refused, so a bad paste never leaves the Contact page without a map.
    if (data.map_url !== undefined) {
      Object.assign(data, await resolveMapLink(data.map_url));
    }
    const rows = Object.entries(data)
      .filter(([key]) => (SETTING_KEYS as readonly string[]).includes(key))
      .map(([key, value]) => ({
        key,
        value: (value ?? "").trim().slice(0, 500),
        updated_at: new Date().toISOString(),
      }));
    if (rows.length === 0) return { ok: true as const };
    const { error } = await getSupabaseAdmin()
      .from("site_settings")
      .upsert(rows, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Share link → the pin's coordinates, following Google's short-link redirect. */
async function resolveMapLink(raw: string) {
  const link = raw.trim();
  if (!link) return { map_url: "", map_coords: "" };
  if (!isGoogleMapsUrl(link)) {
    throw new Error(
      "That isn't a Google Maps link. In Google Maps, open the studio's pin, tap Share, and paste the link it gives you.",
    );
  }

  let coords = coordsFromMapsUrl(link);
  if (!coords) {
    try {
      const res = await fetch(link, {
        redirect: "follow",
        headers: { "user-agent": "Mozilla/5.0 (MillerArtz studio settings)" },
        signal: AbortSignal.timeout(10_000),
      });
      coords = coordsFromMapsUrl(res.url);
    } catch {
      throw new Error("Couldn't reach Google Maps to read that link. Try saving again in a moment.");
    }
  }
  if (!coords) {
    throw new Error(
      "Couldn't find a location in that link. Open the studio's pin in Google Maps, tap Share, and paste that link.",
    );
  }
  return {
    // Very long URLs would be cut at the 500-character setting limit and stop
    // working, so keep a short canonical link to the pin in that case.
    map_url: link.length <= 500 ? link : pinUrl(coords),
    map_coords: formatCoords(coords),
  };
}

/** The private settings, for the Studio's own form. Admin only. */
export const getPrivateSettings = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  // Written here, inside the handler, so it never reaches the browser bundle.
  // Same fallback enquiry-alerts.ts uses when nothing is saved.
  const out: Record<string, string> = { alert_email: "millarkitumi04@gmail.com" };
  if (!isSupabaseConfigured()) return out;
  const { data } = await getSupabaseAdmin()
    .from("site_settings")
    .select("key,value")
    .in("key", [...PRIVATE_SETTING_KEYS]);
  for (const row of data ?? []) out[row.key] = row.value;
  return out;
});
