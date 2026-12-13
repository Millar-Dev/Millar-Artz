import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { BadgeCheck, ShieldAlert, SearchX } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  btnPrimary,
  container,
  PageHeader,
  textLink,
} from "@/components/site/Editorial";
import { verifyCertificate } from "@/lib/data/certificates";
import { formatSize } from "@/lib/artwork-size";
import { sized } from "@/lib/images";
import { canonical, seoMeta } from "@/lib/seo";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * Verify a certificate of authenticity.
 *
 * The QR code on every certificate opens this page with its number and check
 * code filled in; anyone can also type them from the paper. A match shows
 * what the certificate itself shows — the work, its particulars, the edition,
 * the date of issue — and whether it is still valid. Nothing about the owner
 * is ever shown. A mismatch says only that no certificate matches, never
 * which of the two was wrong.
 */
const searchSchema = z.object({
  n: z.string().max(40).optional(),
  c: z.string().max(40).optional(),
});

export const Route = createFileRoute("/verify")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ n: search.n ?? "", c: search.c ?? "" }),
  loader: async ({ deps }) => {
    if (!deps.n || !deps.c) return { asked: false as const, result: null };
    return {
      asked: true as const,
      result: await verifyCertificate({
        data: { number: deps.n, code: deps.c },
      }),
    };
  },
  head: ({ matches, loaderData }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: [
        ...seoMeta(
          t("Verify a Certificate of Authenticity | MillerArtz"),
          t(
            "Check a MillerArtz certificate of authenticity for an original work by Miller S.K. — enter the certificate number and check code, or scan its QR code.",
          ),
          "/verify",
          undefined,
          lang,
        ),
        // A looked-up certificate is for the person holding it, not for search.
        ...(loaderData?.asked ? [{ name: "robots", content: "noindex" }] : []),
      ],
      links: [canonical("/verify", lang)],
    };
  },
  component: Verify,
});

function Verify() {
  const t = useT();
  const lang = useLang();
  const search = Route.useSearch();
  const { asked, result } = Route.useLoaderData();
  const navigate = useNavigate();
  const [number, setNumber] = useState(search.n ?? "");
  const [code, setCode] = useState(search.c ?? "");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      to: "/verify",
      search: { n: number.trim().toUpperCase(), c: code.trim().toUpperCase() },
    });
  };
  const date = (iso: string) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(
      lang === "sw" ? "sw-TZ" : "en-GB",
      { day: "numeric", month: "long", year: "numeric" },
    );
  const input =
    "w-full border-b border-ink/40 bg-transparent py-2.5 font-brand text-lg uppercase tracking-[0.08em] text-ink placeholder:font-sans placeholder:text-base placeholder:normal-case placeholder:tracking-normal placeholder:text-ink/60 focus:border-ink focus:outline-none";

  return (
    <Layout>
      <PageHeader
        trail={t("Certificates")}
        title={t("Verify a certificate.")}
        intro={t(
          "Every original sold by MillerArtz can come with a certificate of authenticity. Scan its QR code, or enter the number and check code printed at the foot of the certificate.",
        )}
      />

      <section
        className={`${container} grid gap-12 border-t border-ink/15 py-12 md:py-16 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-20`}
      >
        <form
          onSubmit={submit}
          className="space-y-6"
          aria-label={t("Verify a certificate.")}
        >
          <label className="block">
            <span className="text-sm text-ink/75">
              {t("Certificate number")}
            </span>
            <input
              value={number}
              onChange={(e) => setNumber(e.target.value.slice(0, 40))}
              placeholder="MA-2026-0001"
              autoComplete="off"
              spellCheck={false}
              className={input}
            />
          </label>
          <label className="block">
            <span className="text-sm text-ink/75">{t("Check code")}</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.slice(0, 40))}
              placeholder={t("10 letters and numbers")}
              autoComplete="off"
              spellCheck={false}
              className={input}
            />
          </label>
          <button
            type="submit"
            disabled={!number.trim() || !code.trim()}
            className={`${btnPrimary} disabled:opacity-50`}
          >
            {t("Verify")}
          </button>
        </form>

        <div aria-live="polite">
          {!asked ? (
            <div className="pattern-field flex min-h-[14rem] items-end bg-paper p-6">
              <p className="max-w-sm bg-paper/90 p-3 text-[15px] leading-relaxed text-ink/80">
                {t(
                  "The result appears here: the work, its details, the date the certificate was issued, and whether it is still valid.",
                )}
              </p>
            </div>
          ) : !result ? (
            <div className="border-l-2 border-gold pl-6">
              <SearchX size={28} className="text-gold" aria-hidden="true" />
              <h2 className="mt-3 font-display text-4xl text-ink">
                {t("No certificate matches.")}
              </h2>
              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink/80">
                {t(
                  "Check the number and the check code against the paper certificate — both must match exactly. If they do and this still appears, contact the studio before relying on the certificate.",
                )}
              </p>
              <Link to="/contact" className={`${textLink} mt-5 text-ink`}>
                {t("Contact the studio")}
              </Link>
            </div>
          ) : (
            <article className="grid gap-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
              <div className="flex aspect-[4/5] items-center justify-center bg-paper p-[6%]">
                <img
                  src={sized(result.image, 640)}
                  alt={result.title}
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                {result.status === "valid" ? (
                  <p className="inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1.5 text-sm font-medium text-on-gold">
                    <BadgeCheck size={16} /> {t("Valid certificate")}
                  </p>
                ) : (
                  <p className="inline-flex items-center gap-2 border border-gold px-3 py-1.5 text-sm font-medium text-gold">
                    <ShieldAlert size={16} />
                    {t("This certificate was revoked")}
                    {result.revokedOn ? ` · ${date(result.revokedOn)}` : ""}
                  </p>
                )}
                <h2 className="mt-4 font-display text-4xl italic leading-tight text-ink md:text-5xl">
                  {result.title}
                </h2>
                <dl className="mt-5 divide-y divide-ink/15 border-y border-ink/15 text-[15px]">
                  {(
                    [
                      ["Certificate number", result.number],
                      ["Artist", result.artist],
                      ["Year", String(result.year)],
                      ["Medium", t(result.medium)],
                      ...(result.widthCm && result.heightCm
                        ? ([
                            [
                              "Dimensions",
                              formatSize(result.widthCm, result.heightCm, {
                                cm: t("cm"),
                                in: t("in"),
                              }),
                            ],
                          ] as [string, string][])
                        : []),
                      ["Edition", result.edition],
                      ["Date of issue", date(result.issuedOn)],
                    ] as [string, string][]
                  ).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-6 py-2.5">
                      <dt className="text-ink/70">{t(k)}</dt>
                      <dd className="text-right text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
                {result.status === "revoked" && (
                  <p className="mt-4 text-[15px] text-ink/80">
                    {t(
                      "A revoked certificate no longer vouches for the work. Contact the studio for its current status.",
                    )}
                  </p>
                )}
                {result.artworkId && (
                  <Link
                    to="/gallery/$id"
                    params={{ id: result.artworkId }}
                    className={`${textLink} mt-6 text-ink`}
                  >
                    {t("See the work in the gallery")}
                  </Link>
                )}
              </div>
            </article>
          )}
        </div>
      </section>
    </Layout>
  );
}
