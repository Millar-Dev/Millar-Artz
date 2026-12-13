import { createServerFn } from "@tanstack/react-start";
import { requireAdmin } from "./admin-session";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import { SITE_URL } from "../seo";

/**
 * Certificates of authenticity.
 *
 * Issued only from the Studio, only for an artwork that exists in the
 * archive. The artwork's details are copied onto the certificate at issue so
 * it never changes afterwards. Verification is public but needs both the
 * certificate number and its check code — the two printed on the paper and
 * carried by its QR code — and returns only what the paper itself shows,
 * never the collector's name or the studio's notes.
 *
 * Until supabase/migrations/20261213_certificates.sql has been run, the
 * Studio says so and the verify page answers "not found" rather than failing.
 */
export interface CertificateRow {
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
  status: "valid" | "revoked";
  revoked_on: string | null;
  revoked_reason: string;
  created_at: string;
}

/** What anyone holding the certificate may see. */
export interface PublicCertificate {
  number: string;
  title: string;
  artist: string;
  year: number;
  medium: string;
  widthCm: number | null;
  heightCm: number | null;
  image: string;
  edition: string;
  issuedOn: string;
  status: "valid" | "revoked";
  revokedOn: string | null;
  artworkId: string | null;
}

export const ARTIST_NAME = "Miller S.K. (Miller Sunday Kitumi)";
export const NUMBER_PREFIX = "MA";
/** No 0/O, 1/I/L: the code is read off paper and typed by hand. */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 10;

/** The address printed under the QR code and encoded in it. */
export function verifyUrl(number: string, code: string) {
  return `${SITE_URL}/verify?n=${encodeURIComponent(number)}&c=${encodeURIComponent(code)}`;
}

const normalise = (v: string) => v.trim().toUpperCase().replace(/\s+/g, "");

function newCheckCode() {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join(
    "",
  );
}

/** Compares in time that doesn't depend on where the strings differ. */
function sameCode(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const missingTable = (message: string) =>
  /relation .*certificates.* does not exist|schema cache/i.test(message);

export const listCertificates = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ ready: boolean; rows: CertificateRow[] }> => {
    await requireAdmin();
    if (!isSupabaseConfigured()) return { ready: false, rows: [] };
    const { data, error } = await getSupabaseAdmin()
      .from("certificates")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      if (missingTable(error.message)) return { ready: false, rows: [] };
      throw new Error(error.message);
    }
    return { ready: true, rows: (data ?? []) as CertificateRow[] };
  },
);

export interface IssueInput {
  artworkId: string;
  edition?: string;
  issuedOn?: string;
  signed?: boolean;
  collectorName?: string;
  notes?: string;
  /** The CRM client it is issued to, if any. */
  clientId?: string | null;
}

export const issueCertificate = createServerFn({ method: "POST" })
  .validator((input: IssueInput) => input)
  .handler(async ({ data: input }) => {
    await requireAdmin();
    const supabase = getSupabaseAdmin();

    // Only an artwork that exists in the archive can be certified.
    const { data: art, error: artError } = await supabase
      .from("artworks")
      .select("id,title,year,medium,width_cm,height_cm,image_path")
      .eq("id", String(input.artworkId))
      .maybeSingle();
    if (artError) throw new Error(artError.message);
    if (!art) throw new Error("That artwork isn't in the archive.");

    const issuedOn = /^\d{4}-\d{2}-\d{2}$/.test(input.issuedOn ?? "")
      ? input.issuedOn!
      : new Date().toISOString().slice(0, 10);
    const year = issuedOn.slice(0, 4);
    const toNum = (v: unknown) => (v == null || v === "" ? null : Number(v));

    // Running number per year. A clash (two issued at the same moment) is
    // caught by the unique index and retried with the next number.
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: last } = await supabase
        .from("certificates")
        .select("number")
        .like("number", `${NUMBER_PREFIX}-${year}-%`)
        .order("number", { ascending: false })
        .limit(1);
      const lastSeq = Number((last?.[0]?.number ?? "").split("-")[2] ?? 0) || 0;
      const number = `${NUMBER_PREFIX}-${year}-${String(lastSeq + 1 + attempt).padStart(4, "0")}`;
      const { data: row, error } = await supabase
        .from("certificates")
        .insert({
          number,
          check_code: newCheckCode(),
          artwork_id: art.id,
          title: String(art.title).trim(),
          year: Number(art.year),
          medium: String(art.medium).trim(),
          width_cm: toNum(art.width_cm),
          height_cm: toNum(art.height_cm),
          image_path: String(art.image_path),
          edition:
            (input.edition ?? "").trim().slice(0, 120) ||
            "Original — unique work",
          issued_on: issuedOn,
          signed: Boolean(input.signed),
          collector_name: (input.collectorName ?? "").trim().slice(0, 160),
          notes: (input.notes ?? "").trim().slice(0, 2000),
          ...(input.clientId ? { client_id: String(input.clientId) } : {}),
        })
        .select("*")
        .single();
      if (!error) return row as CertificateRow;
      if (missingTable(error.message)) {
        throw new Error(
          "Certificates need one database step first: run supabase/migrations/20261213_certificates.sql in the Supabase SQL editor.",
        );
      }
      if (!/duplicate key|unique/i.test(error.message))
        throw new Error(error.message);
    }
    throw new Error(
      "Couldn't allocate a certificate number — please try again.",
    );
  });

export const revokeCertificate = createServerFn({ method: "POST" })
  .validator((input: { id: string; reason: string }) => input)
  .handler(async ({ data }) => {
    await requireAdmin();
    const reason = data.reason.trim().slice(0, 300);
    if (!reason)
      throw new Error(
        "Say why the certificate is being revoked — it's kept on record.",
      );
    const { error } = await getSupabaseAdmin()
      .from("certificates")
      .update({
        status: "revoked",
        revoked_on: new Date().toISOString().slice(0, 10),
        revoked_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** The full record, for the Studio's printable page. */
export const getCertificateForPrint = createServerFn({ method: "GET" })
  .validator((number: string) => normalise(String(number)).slice(0, 40))
  .handler(async ({ data: number }) => {
    await requireAdmin();
    const supabase = getSupabaseAdmin();
    const [{ data, error }, { data: signature }] = await Promise.all([
      supabase
        .from("certificates")
        .select("*")
        .eq("number", number)
        .maybeSingle(),
      supabase
        .from("site_images")
        .select("image_path")
        .eq("id", "certificate_signature")
        .maybeSingle(),
    ]);
    if (error && !missingTable(error.message)) throw new Error(error.message);
    if (!data) return null;
    return {
      certificate: data as CertificateRow,
      signature: (signature?.image_path as string | undefined) || null,
    };
  });

/** Public. Both number and check code must match; otherwise "not found",
 *  with no hint about which part was wrong. */
export const verifyCertificate = createServerFn({ method: "GET" })
  .validator((input: { number: string; code: string }) => ({
    number: normalise(String(input.number ?? "")).slice(0, 40),
    code: normalise(String(input.code ?? "")).slice(0, 40),
  }))
  .handler(async ({ data }): Promise<PublicCertificate | null> => {
    if (!data.number || !data.code || !isSupabaseConfigured()) return null;
    const { data: row, error } = await getSupabaseAdmin()
      .from("certificates")
      .select(
        "number,check_code,artwork_id,title,year,medium,width_cm,height_cm,image_path,edition,issued_on,status,revoked_on",
      )
      .eq("number", data.number)
      .maybeSingle();
    if (error || !row || !sameCode(String(row.check_code), data.code))
      return null;
    return {
      number: row.number as string,
      title: row.title as string,
      artist: ARTIST_NAME,
      year: Number(row.year),
      medium: row.medium as string,
      widthCm: row.width_cm == null ? null : Number(row.width_cm),
      heightCm: row.height_cm == null ? null : Number(row.height_cm),
      image: row.image_path as string,
      edition: row.edition as string,
      issuedOn: row.issued_on as string,
      status: row.status === "revoked" ? "revoked" : "valid",
      revokedOn: (row.revoked_on as string | null) ?? null,
      artworkId: (row.artwork_id as string | null) ?? null,
    };
  });
