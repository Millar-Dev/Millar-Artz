import { useT } from "@/lib/i18n";
import { STATUS_LABEL, type ArtworkStatus } from "@/lib/gallery-data";

/**
 * Availability, as a gallery writes it beside a price: plain words. A small
 * square marks a piece that can be bought; sold and not-for-sale stay grey.
 */
export function StatusPill({ status }: { status: ArtworkStatus }) {
  const t = useT();
  // A small mark for the two "live" states — a piece you can buy, and one
  // still being made — so neither reads as a dead grey line.
  const marked = status === "available" || status === "work_in_progress";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 text-sm ${marked ? "text-ink" : "text-ink/70"}`}
    >
      {marked && <span aria-hidden="true" className="h-2 w-2 bg-gold" />}
      {t(STATUS_LABEL[status] ?? status)}
    </span>
  );
}
