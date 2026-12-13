import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { checkAdminSession } from "@/lib/data/admin-auth";
import {
  ARTIST_NAME,
  getCertificateForPrint,
  verifyUrl,
} from "@/lib/data/certificates";
import { CertificateDocument } from "@/components/site/CertificateDocument";

/**
 * Studio → one certificate, ready to print or save as PDF.
 *
 * Signed-in only: the page carries the check code, which is what makes a
 * certificate verifiable, so it is never public and never indexed. The
 * browser's own print dialog produces the PDF ("Save as PDF"), sized to A4
 * by the certificate's print styles.
 */
export const Route = createFileRoute("/studio_/certificate/$number")({
  loader: async ({ params }) => {
    const { isAdmin } = await checkAdminSession();
    if (!isAdmin) return { isAdmin: false as const };
    const found = await getCertificateForPrint({ data: params.number });
    return { isAdmin: true as const, found };
  },
  head: ({ params }) => ({
    meta: [
      { title: `Certificate ${params.number} — MillerArtz Studio` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CertificatePage,
});

function CertificatePage() {
  const data = Route.useLoaderData();
  const { number } = Route.useParams();

  if (!data.isAdmin) {
    return (
      <main className="mx-auto max-w-md px-6 py-24">
        <p className="font-display text-3xl text-ink">
          Sign in to the Studio to open certificates.
        </p>
        <Link
          to="/studio"
          className="mt-6 inline-block underline underline-offset-4"
        >
          Go to the Studio
        </Link>
      </main>
    );
  }
  if (!data.found) {
    return (
      <main className="mx-auto max-w-md px-6 py-24">
        <p className="font-display text-3xl text-ink">
          No certificate numbered {number}.
        </p>
        <Link
          to="/studio"
          hash="certificates"
          className="mt-6 inline-block underline underline-offset-4"
        >
          Back to certificates
        </Link>
      </main>
    );
  }

  const { certificate: c, signature } = data.found;
  return (
    <main className="min-h-screen bg-paper pb-16 print:min-h-0 print:bg-transparent print:p-0">
      <div className="print-hide sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 bg-canvas px-4 py-3 md:px-8">
        <Link
          to="/studio"
          hash="certificates"
          className="inline-flex items-center gap-2 text-sm text-ink/80 hover:text-ink"
        >
          <ArrowLeft size={16} /> Studio — certificates
        </Link>
        <p className="text-sm text-ink/70">
          {c.number} ·{" "}
          {c.status === "revoked" ? `revoked ${c.revoked_on ?? ""}` : "valid"}
          {c.collector_name
            ? ` · issued to ${c.collector_name} (not printed)`
            : ""}
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-gold px-4 py-2 text-sm font-medium text-on-gold hover:bg-gold-soft"
        >
          <Printer size={15} /> Print / Save as PDF
        </button>
      </div>
      <div className="overflow-x-auto px-4 pt-8 md:px-8 print:overflow-visible print:p-0">
        <CertificateDocument
          c={{
            number: c.number,
            checkCode: c.check_code,
            verifyUrl: verifyUrl(c.number, c.check_code),
            title: c.title,
            artist: ARTIST_NAME,
            year: c.year,
            medium: c.medium,
            widthCm: c.width_cm == null ? null : Number(c.width_cm),
            heightCm: c.height_cm == null ? null : Number(c.height_cm),
            image: c.image_path,
            edition: c.edition,
            issuedOn: c.issued_on,
            status: c.status,
            revokedOn: c.revoked_on,
            signatureUrl: c.signed ? signature : null,
          }}
        />
      </div>
    </main>
  );
}
