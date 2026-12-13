import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/qms/dashboard";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/manager")({
  head: () => pageMeta("لوحة المدير"),
  component: Manager,
});
function Manager() {
  return <Dashboard dashboardRole="manager" />;
}
