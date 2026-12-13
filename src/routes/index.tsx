import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/qms/dashboard";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/")({
  head: () => pageMeta("لوحة التحكم"),
  component: Index,
});
function Index() {
  return <Dashboard dashboardRole="supervisor" />;
}
