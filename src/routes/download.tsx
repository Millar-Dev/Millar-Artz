import { createFileRoute, redirect } from "@tanstack/react-router";

// millerartz.com/download — a short address for the Easelbook download page.
export const Route = createFileRoute("/download")({
  beforeLoad: () => {
    throw redirect({ to: "/easelbook", hash: "download", statusCode: 301 });
  },
});
