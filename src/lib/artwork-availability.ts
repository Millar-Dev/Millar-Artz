import type { Artwork, ArtworkStatus } from "./gallery-data";

/**
 * One place that answers every "what may the public see or do with this
 * piece?" question, so the homepage, gallery, search, Quick View, detail
 * pages, related and saved works, viewing rooms, shared links, social
 * previews, structured data and WhatsApp links all agree.
 *
 * The rules in one sentence: a price and a purchase exist only for a
 * finished piece that is actually for sale (`available` with a price). A
 * work in progress is a preview — blurred in grids, clear on its own page,
 * never priced in public, enquiries only. Everything else (reserved, sold,
 * not-for-sale) is shown with its status and no price.
 *
 * These take the narrowest shape each rule needs, so they work on a full
 * `Artwork`, on a viewing-room row, or on a raw database row alike.
 */

type Priced = { status: ArtworkStatus; price?: number | null };
type Statused = { status: ArtworkStatus };

/** A finished piece, offered for sale, with a price set. The only state that
 *  shows a price or a buy action anywhere on the public site. */
export function canPurchase(a: Priced): boolean {
  return a.status === "available" && a.price != null;
}

/** Whether a price may ever be shown to the public for this piece. Identical
 *  to {@link canPurchase} today, but named for the question it answers so a
 *  future "price on request" state wouldn't be mistaken for a buyable one. */
export function canShowPrice(a: Priced): boolean {
  return canPurchase(a);
}

/** Still in the studio. */
export function isWorkInProgress(a: Statused): boolean {
  return a.status === "work_in_progress";
}

/** Finished — anything that is not a work in progress. Used to put completed
 *  work first in the hero, portfolio and featured selections. */
export function isCompleted(a: Statused): boolean {
  return a.status !== "work_in_progress";
}

/** Whether the thumbnail should carry a soft blur in grids and Quick View.
 *  Only a work in progress, and only when the artist hasn't turned it off.
 *  The detail page always reveals the clear photograph regardless. */
export function shouldBlurThumbnail(a: Artwork): boolean {
  return isWorkInProgress(a) && a.blurThumbnail !== false;
}

/** Whether the piece belongs in an "Available to buy" collection or filter. */
export function canAppearInAvailable(a: Priced): boolean {
  return canPurchase(a);
}

/** Whether a visitor can send an enquiry about the piece. Any published piece
 *  can be asked about; works in progress and reserved pieces especially. */
export function canEnquire(_a: Statused): boolean {
  return true;
}

/** Whether a commercial `Offer` (a real price, InStock) may appear in this
 *  piece's structured data. Never for anything that isn't actually for sale. */
export function canGenerateCommercialOffer(a: Priced): boolean {
  return canPurchase(a);
}

export type ArtworkCta = "buy" | "enquire-wip" | "enquire" | "commission";

/** The primary call to action for a piece on its own page. */
export function primaryCta(a: Artwork): ArtworkCta {
  if (canPurchase(a)) return "buy";
  if (isWorkInProgress(a)) return "enquire-wip";
  if (a.status === "reserved") return "enquire";
  // Sold / not-for-sale: a dead end for a purchase, so offer a commission.
  return "commission";
}

/**
 * The standard wording for a work-in-progress detail page, used when the
 * artist hasn't written a studio note of their own. Deliberately promises
 * nothing about dates, prices or future availability.
 */
export const WIP_DETAIL_TEXT =
  "This painting is still taking shape in the studio. The image shows its current stage, and further details and finishing touches are yet to come. The original is currently unavailable for purchase — you're welcome to enquire about its future availability.";

/**
 * A WhatsApp / enquiry draft for a work in progress: the title and page link,
 * no price and no suggestion of an immediate purchase.
 */
export function wipEnquiryMessage(title: string, url: string): string {
  return `Hello Miller, I'm interested in "${title}", which I saw in your Work in Progress collection. Could you please let me know more about its future availability? ${url}`;
}

/**
 * The public face of a database row: a finished-and-for-sale piece keeps its
 * price; everything else has it blanked, so a private future figure stored on
 * a work in progress never reaches the browser — not in the page, not in the
 * hydration payload. CSS hiding alone would still ship the number.
 */
export function toPublicRow<T extends { status: string; price: number | null }>(
  row: T,
): T {
  // Keep the price only for a piece the public can actually buy: a finished
  // "available" piece, or a legacy "featured" row that carried a price (the
  // pre-migration way of marking a piece for sale — normalizeStatus maps
  // "featured" + price to "available"). Stripping the price before
  // normalizeStatus runs would otherwise push such a row to "not for sale".
  // Everything else — work in progress, reserved, sold, not-for-sale, or a
  // featured row with no price — has its private figure withheld.
  const purchasable =
    row.status === "available" ||
    (row.status === "featured" && row.price != null);
  return purchasable ? row : { ...row, price: null };
}
