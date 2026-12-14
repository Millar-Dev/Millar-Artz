import { createFileRoute } from "@tanstack/react-router";
import { startGoogle } from "@/lib/data/portal-google";

/** Starts "Continue with Google": a redirect to Google, nothing to show. */
export const Route = createFileRoute("/account_/google")({
  server: {
    handlers: {
      GET: async ({ request }) => startGoogle(request),
    },
  },
});
