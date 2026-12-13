import { createFileRoute, redirect } from "@tanstack/react-router";

// The guides are listed on the tools page.
export const Route = createFileRoute("/guides")({
  beforeLoad: () => {
    throw redirect({ to: "/tools", hash: "guides", statusCode: 301 });
  },
});
