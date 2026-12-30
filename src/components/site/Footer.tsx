import { Link, useLoaderData } from "@tanstack/react-router";
import { disciplines } from "@/lib/gallery-data";
import { MessageCircle, Mail, ArrowRight } from "lucide-react";
import { savedProfiles } from "@/lib/social";
import { SocialIcon } from "./SocialIcon";
import { BrandLockup } from "./BrandLogo";
import { ReviewLink } from "./ReviewLink";
import { SETTING_DEFAULTS } from "@/lib/data/site-settings";
import { useT } from "@/lib/i18n";

/**
 * The footer is the site map. The bar carries five words; everything else a
 * visitor might be looking for — FAQ, training, the app, the newsletter, a
 * review — is here, grouped by what it is for, with the studio's contact
 * details first because that is what most people scroll down for.
 */
export function Footer() {
  const t = useT();
  // Contact details and social links come from the root loader so they're
  // editable in the Studio without a deploy.
  const settings =
    useLoaderData({ from: "__root__", structuralSharing: false }) ??
    SETTING_DEFAULTS;

  const heading = "mb-4 font-sans text-sm text-band-foreground/60";
  const link = "block py-1 text-[15px] text-band-foreground/90 hover:text-gold";

  return (
    <footer className="bg-band text-band-foreground">
      {/* The brand's doorway pattern — the original tile, at full strength —
          as the footer's top edge, fading into the plum below it. */}
      <div
        aria-hidden="true"
        className="pattern-doorways relative h-20 md:h-24"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-band" />
      </div>
      <div className="mx-auto max-w-[90rem] px-4 md:px-8">
        {/* The one thing worth repeating at the foot of every page. */}
        <Link
          to="/commissions"
          className="group flex items-center justify-between gap-6 border-b border-band-foreground/15 pb-10 pt-2 md:pb-14"
        >
          <span className="font-display text-3xl leading-tight md:text-5xl">
            {t("Commission a Piece")}
          </span>
          <ArrowRight
            size={32}
            className="shrink-0 text-gold transition-transform group-hover:translate-x-1"
          />
        </Link>

        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <BrandLockup className="text-[15px]" markClassName="h-9 w-auto" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-band-foreground/70">
              {t(
                "One threshold, five disciplines — painting, music, dance, sculpture and acrobatics, under one roof in Arusha, Tanzania.",
              )}
            </p>
            <h2 className={`mt-8 ${heading}`}>{t("Connect")}</h2>
            <div className="text-[15px] text-band-foreground/90">
              {settings.phone_primary && (
                <a
                  href={`tel:${settings.phone_primary.replace(/\s/g, "")}`}
                  className={link}
                >
                  {settings.phone_primary}
                </a>
              )}
              {settings.phone_secondary && (
                <a
                  href={`tel:${settings.phone_secondary.replace(/\s/g, "")}`}
                  className={link}
                >
                  {settings.phone_secondary}
                </a>
              )}
              {settings.email && (
                <a href={`mailto:${settings.email}`} className={link}>
                  {settings.email}
                </a>
              )}
              <p className="py-1">Arusha, Tanzania</p>
            </div>
            <div className="mt-4 flex gap-5">
              {/* Only rendered once a real profile URL is saved in the Studio —
                  an icon linking to instagram.com's homepage is worse than none. */}
              {savedProfiles(settings).map((p) => (
                <a
                  key={p.key}
                  href={p.href}
                  target="_blank"
                  rel="noopener"
                  aria-label={p.label}
                  className="text-band-foreground/70 hover:text-gold"
                >
                  <SocialIcon platform={p.key} size={18} />
                </a>
              ))}
              {settings.whatsapp_number && (
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noopener"
                  aria-label="WhatsApp"
                  className="text-band-foreground/70 hover:text-gold"
                >
                  <MessageCircle size={18} />
                </a>
              )}
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  aria-label="Email"
                  className="text-band-foreground/70 hover:text-gold"
                >
                  <Mail size={18} />
                </a>
              )}
            </div>
          </div>

          <div>
            <h2 className={heading}>{t("Explore")}</h2>
            <Link to="/gallery" className={link}>
              {t("Full archive")}
            </Link>
            <Link to="/portfolio" className={link}>
              {t("Portfolio")}
            </Link>
            <Link to="/murals" className={link}>
              {t("Murals")}
            </Link>
            <Link to="/commissions" className={link}>
              {t("Commissions")}
            </Link>
            <Link to="/journal" className={link}>
              {t("Journal")}
            </Link>
            <Link to="/collectors" className={link}>
              {t("Collectors")}
            </Link>
            <Link to="/account" className={link}>
              {t("Client account")}
            </Link>
            <Link to="/about" className={link}>
              {t("About Us")}
            </Link>
            <Link to="/contact" className={link}>
              {t("Contact")}
            </Link>
            <ReviewLink settings={settings} variant="link" className={link} />
          </div>

          <div>
            <h2 className={heading}>{t("Departments")}</h2>
            {disciplines.map((d) => (
              <Link
                key={d.id}
                to={d.slug}
                className={`${link} flex items-center gap-2.5`}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0"
                  style={{ backgroundColor: d.accent }}
                />
                {t(d.label)}
              </Link>
            ))}
          </div>

          <div>
            <h2 className={heading}>{t("More")}</h2>
            <Link to="/learn" className={link}>
              {t("Learn")}
            </Link>
            <Link to="/learn/training" className={link}>
              {t("Training & coaching")}
            </Link>
            <Link to="/easelbook" className={link}>
              {t("Easelbook app")}
            </Link>
            <Link to="/easelbook/learn" className={link}>
              {t("Easelbook tutorials")}
            </Link>
            <Link to="/tools" className={link}>
              {t("Pricing tools & guides")}
            </Link>
            <Link to="/subscription" className={link}>
              {t("Subscription")}
            </Link>
            <h2 className={`mt-8 ${heading}`}>{t("Help")}</h2>
            <Link to="/faq" className={link}>
              {t("FAQ")}
            </Link>
            <Link to="/faq" hash="delivery" className={link}>
              {t("Shipping & delivery")}
            </Link>
            <Link to="/faq" hash="payment" className={link}>
              {t("Payment")}
            </Link>
            <Link to="/verify" className={link}>
              {t("Verify a certificate")}
            </Link>
            <Link to="/accessibility" className={link}>
              {t("Accessibility")}
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-band-foreground/15 py-6 text-sm text-band-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {t("© {year} MillerArtz Studio. All rights reserved.", {
              year: new Date().getFullYear(),
            })}
          </p>
          <p>{t("Where imagination meets creativity.")}</p>
        </div>
      </div>
    </footer>
  );
}
