import { parseLegacyDimensions } from "./artwork-size";

/**
 * Where a piece is in its life, and whether it can be bought. "Featured" used
 * to be a status too, which mixed two questions; it is now its own flag.
 * "Commissioned" pieces became not_for_sale — they belong to the client who
 * asked for them.
 *
 * - available       finished and for sale (the only status that shows a price)
 * - work_in_progress still in the studio: a blurred preview, no price, enquiries
 *                     only. Its stored price is a private future figure.
 * - reserved        spoken for but not yet sold — shown, not purchasable
 * - sold            in a collection
 * - not_for_sale    kept, or a commission that belongs to someone
 *
 * Only ever widen this set here, in ARTWORK_STATUSES, STATUS_LABEL and
 * normalizeStatus together — the database's status CHECK constraint must be
 * widened to match in the same migration, or a save will be rejected.
 */
export type ArtworkStatus =
  | "available"
  | "work_in_progress"
  | "reserved"
  | "sold"
  | "not_for_sale";
export const ARTWORK_STATUSES: ArtworkStatus[] = [
  "available",
  "work_in_progress",
  "reserved",
  "sold",
  "not_for_sale",
];
export const STATUS_LABEL: Record<ArtworkStatus, string> = {
  available: "Available",
  work_in_progress: "Work in Progress",
  reserved: "Reserved",
  sold: "Sold",
  not_for_sale: "Not for sale",
};

export type ArtworkCategory =
  | "hyperrealism"
  | "portraits"
  | "wildlife"
  | "traditional"
  | "abstract"
  | "illusional"
  | "mural"
  | "modern"
  | "cartoons";

export interface Artwork {
  id: string;
  title: string;
  category: ArtworkCategory;
  categoryLabel: string;
  medium: string;
  /** Centimetres. Null when the size isn't recorded. */
  widthCm: number | null;
  heightCm: number | null;
  status: ArtworkStatus;
  /** Shown first where the site picks a handful of pieces. */
  featured: boolean;
  /** For a work in progress: whether its thumbnail is softly blurred in grids
   *  (the detail page always reveals the clear photo). Defaults to true. */
  blurThumbnail: boolean;
  /** An optional note from the artist shown in place of the standard
   *  work-in-progress wording. Public. Null when unset. */
  studioNote: string | null;
  image: string;
  /** The surface before the work was made — murals show it beside the finished
   *  wall. Null when there is no such photo. */
  beforeImage: string | null;
  description: string;
  year: number;
  sortOrder: number;
  /** Always set when available; optional (and never shown) otherwise. */
  price: number | null;
  currency: string;
}

/** Shape returned by the artworks table — kept separate from Artwork so the
 * DB's snake_case columns don't leak into the rest of the app. */
export interface ArtworkDbRow {
  id: string;
  title: string;
  category: string;
  category_label: string;
  medium: string;
  dimensions: string | null;
  width_cm?: number | string | null;
  height_cm?: number | string | null;
  featured?: boolean | null;
  blur_thumbnail?: boolean | null;
  studio_note?: string | null;
  before_image_path?: string | null;
  status: string;
  description: string;
  year: number;
  image_path: string;
  sort_order: number;
  price: number | null;
  currency: string | null;
}

/** Status as stored before the 2026-09-19 migration, mapped onto the new set,
 *  so the site reads correctly whether or not the migration has run yet. */
function normalizeStatus(row: ArtworkDbRow): ArtworkStatus {
  switch (row.status) {
    case "available":
    case "work_in_progress":
    case "reserved":
    case "sold":
    case "not_for_sale":
      return row.status;
    case "featured":
      return row.price != null ? "available" : "not_for_sale";
    default: // "commission" and anything unexpected: not for sale
      return "not_for_sale";
  }
}

const num = (v: number | string | null | undefined) =>
  v == null || v === "" ? null : Number(v);

export function fromArtworkRow(row: ArtworkDbRow): Artwork {
  const legacy = parseLegacyDimensions(row.dimensions);
  const migrated = row.width_cm !== undefined;
  return {
    id: row.id,
    title: row.title.trim(),
    category: row.category as ArtworkCategory,
    categoryLabel: row.category_label.trim(),
    medium: row.medium.trim(),
    widthCm: migrated ? num(row.width_cm) : legacy.width,
    heightCm: migrated ? num(row.height_cm) : legacy.height,
    status: normalizeStatus(row),
    featured: row.featured ?? row.status === "featured",
    // Blur a work-in-progress thumbnail unless the artist has turned it off.
    blurThumbnail: row.blur_thumbnail ?? true,
    studioNote: row.studio_note?.trim() || null,
    image: row.image_path,
    beforeImage: row.before_image_path ?? null,
    description: row.description.trim(),
    year: row.year,
    sortOrder: row.sort_order,
    price: row.price ?? null,
    // Prices are set in shillings unless a piece says otherwise.
    currency: row.currency ?? "TZS",
  };
}


export const categories: {
  value: ArtworkCategory | "all";
  label: string;
  blurb: string;
}[] = [
  { value: "all", label: "All Works", blurb: "The full collection, every discipline." },
  {
    value: "hyperrealism",
    label: "Hyperrealism",
    blurb: "Graphite and charcoal studies rendered to the edge of photographic detail.",
  },
  {
    value: "portraits",
    label: "Portraits",
    blurb: "Faces, memory and likeness — commissioned and personal.",
  },
  {
    value: "wildlife",
    label: "Wildlife",
    blurb: "East African wildlife in acrylic and oil, observed closely.",
  },
  {
    value: "traditional",
    label: "Traditional",
    blurb: "Cultural scenes and community commissions rooted in heritage.",
  },
  {
    value: "abstract",
    label: "Abstract",
    blurb: "Colour, gesture and emotion released from the literal.",
  },
  {
    value: "illusional",
    label: "Illusional",
    blurb: "Perception bent — familiar forms made strange.",
  },
  {
    value: "mural",
    label: "Mural",
    blurb: "Large-scale work taken off the canvas and onto real walls.",
  },
  {
    value: "modern",
    label: "Modern",
    blurb: "Contemporary shape, silhouette and stylisation.",
  },
  {
    value: "cartoons",
    label: "Cartoons",
    blurb: "Character illustration in bold outline and flat colour.",
  },
];

/** Disciplines the studio is building toward beyond the canvas — no artwork yet, open for commission conversations. */
/** One of the five departments. Each keeps the arch and takes its own accent
 *  colour and its own object in the doorway — never just a colour swap.
 *
 *  This is the spine of the site: the home page is a directory onto these
 *  five, and each has a page of its own. */
export interface Discipline {
  id: DisciplineId;
  label: string;
  /** Route path. Literal union rather than `string` so the router can still
   *  type-check every <Link to={d.slug}>. Kept as the artist named them,
   *  plurals and all. */
  slug: "/paintings" | "/music" | "/dance" | "/sculpting" | "/acrobatics";
  /** One line under the department name. */
  tagline: string;
  /** Card copy on the home directory. */
  blurb: string;
  /** Opening paragraph on the department's own page. */
  intro: string;
  /** What the department actually takes on. */
  offerings: string[];
  /** "live" has work to show; "open" is taking commissions but has no
   *  archive on the site yet. */
  status: "live" | "open";
  /** The department accent, straight from the brand's colour system. Used for
   *  the mark's keystone, buttons and rules. */
  accent: string;
  /** The accent's OKLCH hue angle.
   *
   *  The page ground is built from this rather than by tinting cream with the
   *  accent: mixing a dark, half-saturated colour into warm ivory cancels its
   *  chroma — dance came out grey-green and acrobatics came out plain grey.
   *  Holding the hue and moving only lightness keeps every department
   *  recognisable, and lets the theme toggle take the light out of a colour
   *  instead of replacing it. */
  hue: number;
}

export type DisciplineId =
  | "painting"
  | "music"
  | "dance"
  | "sculpture"
  | "acrobatics";

export const disciplines: Discipline[] = [
  {
    id: "painting",
    label: "Paintings",
    slug: "/paintings",
    tagline: "Brush, graphite and pigment",
    blurb:
      "Hyperrealism, wildlife, portraiture, murals and more — the department with an archive you can browse today.",
    intro:
      "Painting is where MillerArtz began, and it is still the department with the deepest archive. Hyperrealistic graphite and charcoal built over hundreds of hours of observation, wildlife in acrylic and oil rooted in East Africa, commissioned portraits, traditional and cultural scenes, murals at architectural scale, and work that refuses to sit in any of those boxes.",
    offerings: [
      "Hyperrealism & graphite",
      "Portrait commissions",
      "Wildlife in oil & acrylic",
      "Traditional & cultural work",
      "Murals & large format",
      "Abstract, modern & illusional",
    ],
    status: "live",
    accent: "#c9913a",
    hue: 74.9,
  },
  {
    id: "music",
    label: "Music",
    slug: "/music",
    tagline: "Composition, recording and sound",
    blurb:
      "Original composition, recording and sound design — written for the room it will be heard in.",
    intro:
      "Music at MillerArtz is written for a purpose and a place: a score for a film, a track for a campaign, a piece for a room and the people who will be standing in it. Composition, arrangement, recording and mixing, with session players brought in where the work asks for them.",
    offerings: [
      "Original composition",
      "Scoring for film & video",
      "Recording & production",
      "Arrangement for live performance",
      "Sound design",
      "Session collaboration",
    ],
    status: "open",
    accent: "#6b2140",
    hue: 358.0,
  },
  {
    id: "dance",
    label: "Dance",
    slug: "/dance",
    tagline: "Choreography and live performance",
    blurb:
      "Choreography and staged movement for events, film and campaigns — plus training for those who want to learn it.",
    intro:
      "Movement staged for an audience. Choreography built around traditional and contemporary East African forms, rehearsed with the performers who will dance it, and shaped for the space it will be performed in — a stage, a street, a camera.",
    offerings: [
      "Choreography for stage",
      "Movement for film & campaigns",
      "Event and ceremony performance",
      "Traditional & contemporary forms",
      "Workshops & training",
      "Company collaboration",
    ],
    status: "open",
    accent: "#2f6259",
    hue: 180.7,
  },
  {
    id: "sculpture",
    label: "Sculpting",
    slug: "/sculpting",
    tagline: "Form you can walk around",
    blurb:
      "Carved, cast and constructed work — commissions in wood, stone, metal and mixed material.",
    intro:
      "Three-dimensional work made by hand: carved from wood and stone, cast in metal and resin, or constructed from material chosen for the piece. Sculpture is commissioned the way architecture is — a conversation about site, scale and material before anything is cut.",
    offerings: [
      "Carving in wood & stone",
      "Casting in metal & resin",
      "Constructed & mixed material",
      "Portrait & figure work",
      "Public and site-specific pieces",
      "Restoration & finishing",
    ],
    status: "open",
    accent: "#a85c32",
    hue: 47.9,
  },
  {
    id: "acrobatics",
    label: "Acrobatics",
    slug: "/acrobatics",
    tagline: "Strength, balance and aerial work",
    blurb:
      "Trained physical performance for stage and event — and coaching for the people who want to do it.",
    intro:
      "Trained physical performance: floor acrobatics, balance and partner work, aerial apparatus and rings. Booked as an act for an event or a stage, built as a routine around a brief, and taught to people who want to learn it properly and safely.",
    offerings: [
      "Stage & event performance",
      "Aerial and apparatus work",
      "Partner & group balance",
      "Routine built to a brief",
      "Coaching & conditioning",
      "Troupe collaboration",
    ],
    status: "open",
    accent: "#3a4a66",
    hue: 261.3,
  },
];

/** Lookup for the department routes. */
export const disciplineBySlug = (slug: string) =>
  disciplines.find((d) => d.slug === slug);

export const commissionSteps = [
  {
    step: "01",
    title: "Consult",
    body: "Share your reference photos or idea, preferred category and size. A quotation and timeline follow within days.",
  },
  {
    step: "02",
    title: "Create",
    body: "The piece is built by hand in the studio, with progress shared along the way for portraits and larger commissions.",
  },
  {
    step: "03",
    title: "Deliver",
    body: "Your finished piece is prepared for collection or delivery — framed, mounted, or ready for installation on site for murals.",
  },
];
