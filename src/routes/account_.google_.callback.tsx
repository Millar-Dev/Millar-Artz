import { createFileRoute } from "@tanstack/react-router";
import { finishGoogle } from "@/lib/data/portal-google";

/** Where Google sends the visitor back after they choose an account. */
export const Route = createFileRoute("/account_/google_/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => finishGoogle(request),
    },
  },
});
