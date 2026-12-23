import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/recit")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
