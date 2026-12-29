import { createClient } from "@supabase/supabase-js";

/**
 * Schema for the tables in supabase/schema.sql.
 *
 * Without this generic, supabase-js infers every table row as `never`, so
 * inserts and updates fail to typecheck and — worse — genuine mistakes in
 * column names go unnoticed. Keep this in sync with schema.sql.
 */
interface TableConfig<Row, Insert = Row, Update = Partial<Row>> {
  Row: Row;
  Insert: Insert;
  Update: Update;
  /** Required by supabase-js's GenericTable constraint. Without it the whole
   *  Database type silently fails the constraint and every row falls back to
   *  `never`, which is what hid a broken insert from the compiler before. */
  Relationships: [];
}

/** A type alias, not an interface, on purpose: supabase-js requires every Row
 *  to be assignable to Record<string, unknown>, which interfaces are not. One
 *  non-conforming table makes the whole schema fall through and every table's
 *  rows type as `never`. */
export type AnalyticsEventRow = {
  id: number;
  created_at: string;
  kind: "pageview" | "interaction";
  name: string;
  path: string;
  source: string;
  referrer: string;
  country: string;
  region: string;
  city: string;
  device: string;
  browser: string;
  visitor: string;
  entry: boolean;
};

export type ClientErrorRow = {
  id: number;
  created_at: string;
  kind: "error" | "unhandledrejection";
  message: string;
  source: string;
  line: number | null;
  col: number | null;
  stack: string;
  path: string;
  device: string;
  browser: string;
  country: string;
  release: string;
};

export interface Database {
  public: {
    Tables: {
      artworks: TableConfig<{
        id: string;
        title: string;
        category: string;
        category_label: string;
        medium: string;
        /** Legacy free-text size, kept for rollback; the site reads width_cm/height_cm. */
        dimensions?: string | null;
        status: string;
        description: string;
        year: number;
        image_path: string;
        sort_order: number;
        price: number | null;
        currency: string | null;
        /** Added 2026-09-19; the size in cm, replacing `dimensions` text. */
        width_cm?: number | null;
        height_cm?: number | null;
        featured?: boolean;
        /** Added 2026-11-05: the wall before a mural was painted. */
        before_image_path?: string | null;
        /** Added 2026-12-28 (work in progress): blur the thumbnail in grids. */
        blur_thumbnail?: boolean;
        /** Added 2026-12-28: optional public note shown on a work in progress. */
        studio_note?: string | null;
        created_at?: string;
        updated_at?: string;
      }>;
      /** Studio-written content (added 2026-11-06): department media, the
       *  dance and acrobatics classes, and the About page's record. */
      media_items: TableConfig<{
        id?: string;
        collection: string;
        image_path: string | null;
        youtube_url: string | null;
        title: string;
        caption: string;
        sort_order: number;
        published: boolean;
        created_at?: string;
        updated_at?: string;
      }>;
      training_offers: TableConfig<{
        id?: string;
        discipline: string;
        name: string;
        level: string;
        schedule: string;
        location: string;
        price: string;
        notes: string;
        sort_order: number;
        published: boolean;
        created_at?: string;
        updated_at?: string;
      }>;
      about_entries: TableConfig<{
        id?: string;
        kind: string;
        title: string;
        subtitle: string;
        date_text: string;
        url: string | null;
        quote: string;
        name: string;
        place: string;
        artwork_id: string | null;
        sort_order: number;
        published: boolean;
        created_at?: string;
        updated_at?: string;
      }>;
      /** Lessons and articles for /learn (added 2026-09-23). */
      learn_posts: TableConfig<{
        id: string;
        title: string;
        excerpt: string;
        body: string;
        discipline: string;
        cover_path: string | null;
        youtube_url: string | null;
        published: boolean;
        published_at: string | null;
        sort_order: number;
        created_at?: string;
        updated_at?: string;
      }>;
      /** Retired painting slugs and where they now live (301). */
      artwork_redirects: TableConfig<{
        old_id: string;
        new_id: string;
        created_at?: string;
      }>;
      /** CRM (added 2026-12-13): clients, their commissions and the contact
       *  history. Studio-only; never read by a public function. */
      clients: TableConfig<
        {
          id: string;
          name: string;
          email: string;
          phone: string;
          kind: string;
          organisation: string;
          location: string;
          notes: string;
          archived: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          name: string;
          email?: string;
          phone?: string;
          kind?: string;
          organisation?: string;
          location?: string;
          notes?: string;
          archived?: boolean;
          updated_at?: string;
        }
      >;
      commissions: TableConfig<
        {
          id: string;
          client_id: string;
          title: string;
          type: string;
          description: string;
          stage: string;
          stage_changed_at: string;
          budget: string;
          quote_amount: number | null;
          quote_currency: string;
          quote_sent_on: string | null;
          deposit_amount: number | null;
          due_date: string | null;
          inquiry_id: string | null;
          artwork_id: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          client_id: string;
          title: string;
          type?: string;
          description?: string;
          stage?: string;
          stage_changed_at?: string;
          budget?: string;
          quote_amount?: number | null;
          quote_currency?: string;
          quote_sent_on?: string | null;
          deposit_amount?: number | null;
          due_date?: string | null;
          inquiry_id?: string | null;
          artwork_id?: string | null;
          updated_at?: string;
        }
      >;
      client_activities: TableConfig<
        {
          id: string;
          client_id: string;
          commission_id: string | null;
          kind: string;
          body: string;
          amount: number | null;
          occurred_at: string;
          created_at: string;
        },
        {
          client_id: string;
          commission_id?: string | null;
          kind?: string;
          body?: string;
          amount?: number | null;
          occurred_at?: string;
        }
      >;
      /** Certificates of authenticity (added 2026-12-13). The artwork's
       *  details are copied in at issue; collector_name and notes are
       *  studio-only and never leave the server through public functions. */
      certificates: TableConfig<
        {
          id: string;
          number: string;
          check_code: string;
          artwork_id: string | null;
          title: string;
          year: number;
          medium: string;
          width_cm: number | null;
          height_cm: number | null;
          image_path: string;
          edition: string;
          issued_on: string;
          signed: boolean;
          collector_name: string;
          notes: string;
          status: string;
          revoked_on: string | null;
          revoked_reason: string;
          client_id?: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          number: string;
          check_code: string;
          artwork_id: string | null;
          title: string;
          year: number;
          medium: string;
          width_cm: number | null;
          height_cm: number | null;
          image_path: string;
          edition?: string;
          issued_on?: string;
          signed?: boolean;
          collector_name?: string;
          notes?: string;
          client_id?: string | null;
        }
      >;
      site_images: TableConfig<{
        id: string;
        image_path: string;
        caption: string;
        updated_at?: string;
      }>;
      subscribers: TableConfig<{
        email: string;
        tier: string;
        created_at?: string;
      }>;
      // `handled` and `id` are defaulted by Postgres, so they're optional on
      // insert even though every row that comes back has them.
      inquiries: TableConfig<
        {
          id: string;
          full_name: string;
          email: string;
          phone: string;
          style: string;
          budget: string;
          timeline: string;
          subject: string;
          message: string;
          handled: boolean;
          created_at: string;
        },
        {
          id?: string;
          full_name: string;
          email: string;
          phone?: string;
          style?: string;
          budget?: string;
          timeline?: string;
          subject?: string;
          message?: string;
          handled?: boolean;
          created_at?: string;
        }
      >;
      site_settings: TableConfig<{
        key: string;
        value: string;
        updated_at?: string;
      }>;
      // `id` and `created_at` are generated by Postgres.
      analytics_events: TableConfig<
        AnalyticsEventRow,
        Omit<AnalyticsEventRow, "id" | "created_at">
      >;
      client_errors: TableConfig<
        ClientErrorRow,
        Omit<ClientErrorRow, "id" | "created_at">
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// Server-only: uses the service role key, which bypasses Row Level Security.
// Never import this file from client code — the importProtection config in
// vite.config.ts (files under src/lib/data/** that touch it end up inside a
// createServerFn handler, which the build strips from the client bundle).
let client: ReturnType<typeof createClient<Database>> | undefined;

export function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabaseAdmin() {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase isn't configured yet — set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  client = createClient<Database>(url, key, { auth: { persistSession: false } });
  return client;
}

export const ARTWORK_BUCKET = "site-images";
