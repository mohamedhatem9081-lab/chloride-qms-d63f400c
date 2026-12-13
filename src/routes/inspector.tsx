import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/qms/dashboard";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/inspector")({
  head: () => pageMeta("لوحة المفتش"),
  component: Inspector,
});
function Inspector() {
  return <Dashboard dashboardRole="inspector" />;
}
