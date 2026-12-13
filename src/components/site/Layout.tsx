import type { CSSProperties, ReactNode } from "react";
import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { BackToTop } from "./BackToTop";
import { useT } from "@/lib/i18n";

/**
 * The page shell: bar, page, footer.
 *
 * `dept` hands a department's accent and hue to everything inside, so its
 * mark, links and rules pick up its colour. The page ground itself stays the
 * house white (or charcoal at night) — a department is identified by its mark,
 * not by tinting the whole wall.
 *
 * There is deliberately no decoration here any more: no drifting colour, no
 * paint splashes. The artwork is the only colour on the page.
 */
export function Layout({
  children,
  dept,
}: {
  children: ReactNode;
  /** Accent for marks and links, and the OKLCH hue its text tone is built from. */
  dept?: { accent: string; hue: number };
}) {
  const t = useT();
  return (
    <div
      className={`relative min-h-screen site-ground text-ink${dept ? " dept-tinted" : ""}`}
      style={
        dept
          ? ({
              "--dept": dept.accent,
              "--dept-h": dept.hue,
            } as CSSProperties)
          : undefined
      }
    >
      {/* First stop for anyone using a keyboard or a screen reader: the bar
          holds several links before the page itself begins. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-canvas"
      >
        {t("Skip to content")}
      </a>
      <Nav />
      <main id="main">{children}</main>
      <Footer />
      <BackToTop />
    </div>
  );
}
