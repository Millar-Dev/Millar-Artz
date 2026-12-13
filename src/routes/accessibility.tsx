import { createFileRoute, Link, useLoaderData } from "@tanstack/react-router";
import { Layout } from "@/components/site/Layout";
import { container, PageHeader } from "@/components/site/Editorial";
import { SETTING_DEFAULTS } from "@/lib/data/site-settings";
import { canonical, seoMeta } from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * What the site aims for and how to report a barrier. Only things that are
 * true of the site are stated here — the measures listed are built in.
 */
export const Route = createFileRoute("/accessibility")({
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("Accessibility — MillerArtz"),
        t(
          "How the MillerArtz website is built to be usable by everyone, and how to tell the studio about anything that gets in your way.",
        ),
        "/accessibility",
        undefined,
        lang,
      ),
      links: [canonical("/accessibility", lang)],
    };
  },
  component: Accessibility,
});

const MEASURES = [
  "Text and controls are tested against WCAG 2.2 AA contrast in both the light and the dark theme.",
  "Every page can be used with a keyboard, with a visible focus outline and a “Skip to content” link first.",
  "Artwork images carry their titles as alternative text; decorative patterns are hidden from screen readers.",
  "Animation is kept to a minimum and respects the “reduce motion” setting of your device.",
  "The site is available in English and Kiswahili, with each language at its own address.",
  "Full-screen viewing lets you zoom into any artwork with pinch, scroll wheel or the keyboard.",
];

function Accessibility() {
  const t = useT();
  const settings = (useLoaderData({
    from: "__root__",
    structuralSharing: false,
  }) ?? SETTING_DEFAULTS) as typeof SETTING_DEFAULTS;
  return (
    <Layout>
      <PageHeader
        trail={t("Accessibility")}
        title={t("A site everyone can use.")}
        intro={t(
          "MillerArtz aims to meet the WCAG 2.2 AA standard. This is what that means in practice, and how to reach the studio if something doesn't work for you.",
        )}
      />
      <section className={`${container} border-t border-ink/15 py-12 md:py-16`}>
        <ul className="max-w-3xl divide-y divide-ink/15 border-y border-ink/15">
          {MEASURES.map((m) => (
            <li
              key={m}
              className="py-4 text-[17px] leading-relaxed text-ink/85"
            >
              {t(m)}
            </li>
          ))}
        </ul>
        <div className="mt-10 max-w-2xl">
          <h2 className="font-display text-4xl text-ink">
            {t("Found a barrier?")}
          </h2>
          <p className="mt-3 text-[17px] leading-relaxed text-ink/85">
            {t(
              "Tell the studio what you were trying to do and what got in the way, and it will be fixed or answered another way.",
            )}{" "}
            {settings.email && (
              <a
                href={`mailto:${settings.email}`}
                className="underline underline-offset-4 hover:text-gold"
              >
                {settings.email}
              </a>
            )}{" "}
            ·{" "}
            <Link
              to="/contact"
              className="underline underline-offset-4 hover:text-gold"
            >
              {t("Contact")}
            </Link>
          </p>
        </div>
      </section>
    </Layout>
  );
}
