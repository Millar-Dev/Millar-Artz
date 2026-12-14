import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { btnPrimary, btnSecondary, container, PageHeader } from "@/components/site/Editorial";
import { subscribe } from "@/lib/data/subscribers";
import { friendlyError, withRetry } from "@/lib/net";
import { canonical, seoMeta } from "@/lib/seo";
import { translator, useT, langOf } from "@/lib/i18n";

export const Route = createFileRoute("/subscription")({
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("Subscribe — MillerArtz Collector's Circle"),
        t("Join the MillerArtz Collector's Circle for early access to new work by Tanzanian artist Miller S.K., exclusive previews and studio updates."),
        "/subscription",
        undefined,
        lang,
      ),
      links: [canonical("/subscription", lang)],
    };
  },
  component: Subscription,
});

const plans = [
  {
    name: "Free Membership",
    tag: "Complimentary",
    price: "Free",
    features: [
      "Monthly newsletter",
      "New artwork announcements",
      "Studio updates and stories",
      "Occasional promotional offers",
    ],
    cta: "Join for free",
    highlight: false,
  },
  {
    name: "Premium Membership",
    tag: "Collector's Circle",
    price: "By invitation",
    features: [
      "Early access to new collections",
      "Exclusive artwork previews",
      "Priority commission scheduling",
      "Private discount offers",
      "Custom artwork promotions",
    ],
    cta: "Request an invitation",
    highlight: true,
  },
];

function Subscription() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState<"free" | "premium">("free");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("sending");
    try {
      await withRetry(() => subscribe({ data: { email, tier } }));
      setStatus("sent");
      setEmail("");
    } catch (err) {
      setStatus("idle");
      setError(t(friendlyError(err, "Something went wrong. Please try again.")));
    }
  }

  return (
    <Layout>
      <PageHeader
        trail={t("The Collector's Circle")}
        title={t("Be the first to see what's next.")}
        intro={t("Subscribe to receive newsletters, artwork drops, and previews from MillerArtz. Two ways to follow the work — pick the one that suits you.")}
      />

      {/* Plans */}
      <section className={`${container} pb-14 md:pb-20`}>
        <div className="grid border-t border-ink/15 md:grid-cols-2 md:divide-x md:divide-ink/15">
          {plans.map((p) => (
            <div
              key={p.name}
              className="flex flex-col border-b border-ink/15 py-8 text-ink md:px-8 md:first:pl-0"
            >
              <span className="text-sm text-ink/70">
                {t(p.tag)}
              </span>
              <h2 className="mt-3 font-display text-3xl md:text-4xl">
                {t(p.name)}
              </h2>
              <p
                className="mt-2 text-lg text-ink/70"
              >
                {t(p.price)}
              </p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-ink/80">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <Check size={16} className="mt-0.5 shrink-0 text-ink/70" />
                    <span>{t(f)}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => {
                  setTier(p.highlight ? "premium" : "free");
                  document
                    .getElementById("subscribe-form")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`mt-8 self-start ${p.highlight ? btnPrimary : `${btnSecondary} text-ink`}`}
              >
                {t(p.cta)}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Form */}
      <section
        id="subscribe-form"
        className="border-t border-ink/15 bg-paper py-14 md:py-20"
      >
        <div className={`${container} grid gap-10 lg:grid-cols-2 lg:gap-20`}>
          <div>
            <h2 className="font-display text-4xl text-ink md:text-5xl">
              {t("Join the list")}
            </h2>
            <p className="mt-4 text-ink/70">
              {t("We only send email when there's something worth showing. Unsubscribe any time.")}
            </p>
          </div>

          <form onSubmit={onSubmit} className="max-w-xl space-y-6">
            <div className="flex border border-ink/25">
              {(["free", "premium"] as const).map((v) => (
                <button
                  type="button"
                  key={v}
                  onClick={() => setTier(v)}
                  className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                    tier === v
                      ? "bg-ink text-canvas"
                      : "text-ink/70 hover:text-ink"
                  }`}
                >
                  {t(v === "free" ? "Free" : "Premium")}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="text-sm font-medium text-ink/70">
                {t("Email")}
              </span>
              <input
                type="email"
                required
                maxLength={255}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("you@example.com")}
                className="mt-2 w-full border-b border-ink/40 bg-transparent py-3 text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={status === "sending"}
              className={`${btnPrimary} w-full justify-center disabled:opacity-60`}
            >
              {status === "sending" && <Loader2 size={14} className="animate-spin" />}
              {t(tier === "free" ? "Subscribe for free" : "Request an invitation")}
            </button>

            {error && <p className="text-sm text-gold">{error}</p>}

            {status === "sent" && (
              <p className="text-sm text-ink">
                {t(
                  tier === "free"
                    ? "You're on the list — thank you."
                    : "Thank you — we'll be in touch about the Collector's Circle.",
                )}
              </p>
            )}
          </form>
        </div>
      </section>
    </Layout>
  );
}
