import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Heart } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  ArtworkTile,
  btnPrimary,
  container,
  PageHeader,
  textLink,
} from "@/components/site/Editorial";
import { BrandMark } from "@/components/site/BrandLogo";
import { fromArtworkRow } from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { subscribe } from "@/lib/data/subscribers";
import { friendlyError, withRetry } from "@/lib/net";
import { useSavedArtworks } from "@/lib/saved";
import { canonical, seoMeta } from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * For collectors: the pieces you've saved, and the Collector's Circle.
 *
 * No account is needed for either. Saved pieces live in this browser (see
 * lib/saved.ts); the Circle is the existing newsletter list, joined here in
 * one step. The Circle card carries the brand's doorway pattern — one of the
 * few places the pattern appears at full strength.
 */
export const Route = createFileRoute("/collectors")({
  loader: async () => ({
    artworks: (await listArtworks()).map(fromArtworkRow),
  }),
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("For Collectors — Saved Works & the Collector's Circle | MillerArtz"),
        t(
          "Keep a list of the MillerArtz works you love and join the Collector's Circle for early previews of new paintings by Miller S.K. in Arusha, Tanzania.",
        ),
        "/collectors",
        undefined,
        lang,
      ),
      links: [canonical("/collectors", lang)],
    };
  },
  component: Collectors,
});

function Collectors() {
  const t = useT();
  const { artworks } = Route.useLoaderData();
  const { ids, ready, clear } = useSavedArtworks();
  const saved = ids
    .map((id) => artworks.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      // Joining twice is harmless, so a dropped connection is retried.
      await withRetry(() => subscribe({ data: { email, tier: "free" } }));
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(t(friendlyError(err, "Something went wrong — please try again.")));
    }
  }

  return (
    <Layout>
      <PageHeader
        trail={t("Collectors")}
        title={t("For collectors.")}
        intro={t(
          "Keep a list of the works you'd like to come back to, and be among the first to see new pieces before they're announced.",
        )}
      >
        <Link to="/portfolio" className={`${textLink} text-ink`}>
          {t("Browse the portfolio")}
        </Link>
      </PageHeader>

      {/* ── Saved works ───────────────────────────────────────────── */}
      <section className={`${container} border-t border-ink/15 py-12 md:py-16`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
            {t("Saved works")}
          </h2>
          {saved.length > 0 && (
            <button
              type="button"
              onClick={clear}
              className={`${textLink} text-sm text-ink/80`}
            >
              {t("Clear the list")}
            </button>
          )}
        </div>
        {!ready ? (
          <p className="mt-6 text-ink/70">…</p>
        ) : saved.length === 0 ? (
          <div className="mt-6 max-w-xl">
            <p className="text-lg leading-relaxed text-ink/80">
              {t(
                "Nothing saved yet. Tap the heart on any piece in the gallery and it will wait for you here — on this device, with no account needed.",
              )}
            </p>
            <Link to="/gallery" className={`${btnPrimary} mt-6`}>
              <Heart size={16} /> {t("Browse the gallery")}
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm text-ink/70">
              {t(
                "Kept on this device only. Ask about any of them, or save the link to this page.",
              )}
            </p>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-8 xl:grid-cols-4">
              {saved.map((a) => (
                <li key={a.id}>
                  <ArtworkTile artwork={a} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* ── The Collector's Circle ────────────────────────────────── */}
      <section className="border-t border-ink/15 bg-paper">
        <div
          className={`${container} grid gap-10 py-12 md:py-16 lg:grid-cols-2 lg:items-center lg:gap-20`}
        >
          {/* The membership card: plum, the doorway pattern, the mark. */}
          <div className="pattern-doorways relative aspect-[1.586] w-full max-w-md text-band-foreground">
            <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-band/95 via-band/80 to-band/40 p-6 md:p-8">
              <BrandMark
                className="h-12 w-auto text-band-foreground"
                ground="#2E1620"
                accent="#C9AC7A"
                title=""
              />
              <div>
                <p className="font-display text-3xl">
                  {t("The Collector's Circle")}
                </p>
                <p className="mt-1 text-sm text-band-foreground/80">
                  MillerArtz · Arusha
                </p>
              </div>
            </div>
          </div>
          <div className="max-w-lg">
            <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
              {t("Join the Collector's Circle")}
            </h2>
            <ul className="mt-5 space-y-2 text-[15px] text-ink/85">
              {[
                "Early previews of new work",
                "New collection announcements",
                "Studio stories, now and then",
              ].map((x) => (
                <li key={x} className="flex gap-3">
                  <span aria-hidden="true" className="text-brass">
                    —
                  </span>
                  {t(x)}
                </li>
              ))}
            </ul>
            {status === "sent" ? (
              <p role="status" className="mt-8 text-lg text-ink">
                {t("You're on the list — thank you.")}
              </p>
            ) : (
              <form
                onSubmit={join}
                className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <label className="block flex-1">
                  <span className="text-sm text-ink/75">{t("Email")}</span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value.slice(0, 255))}
                    placeholder={t("you@example.com")}
                    className="mt-1 w-full border-b border-ink/35 bg-transparent py-2.5 text-[16px] text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className={`${btnPrimary} justify-center disabled:opacity-60`}
                >
                  {status === "sending" ? t("Sending…") : t("Join")}
                </button>
              </form>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-gold">
                {error}
              </p>
            )}
            <p className="mt-4 text-sm text-ink/70">
              {t(
                "Email only when there's something worth showing. Unsubscribe any time.",
              )}{" "}
              <Link
                to="/subscription"
                className="underline underline-offset-4 hover:text-gold"
              >
                {t("Premium membership")}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
