import { createFileRoute, redirect } from "@tanstack/react-router";

// Beranda studio langsung membuka panduan merek.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/merek" });
  },
});
