import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { ChargerApp } from "@/components/ChargerApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Charge Near Me" },
      { name: "description", content: "Find and navigate to EV chargers near you" },
      { property: "og:title", content: "Charge Near Me" },
      { property: "og:description", content: "Find and navigate to EV chargers near you" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <ClientOnly fallback={null}>
      <ChargerApp />
    </ClientOnly>
  ),
});
