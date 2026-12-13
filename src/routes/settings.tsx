import { createFileRoute } from "@tanstack/react-router";
import { SectionPage } from "@/components/qms/section-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/settings")({
  head: () => pageMeta("الإعدادات"),
  component: Settings,
});
function Settings() {
  return (
    <SectionPage
      title="الإعدادات"
      description="إعدادات نظام إدارة الجودة واتصال البيانات."
      reports={false}
    />
  );
}
