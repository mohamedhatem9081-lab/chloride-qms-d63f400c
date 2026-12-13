import { createFileRoute } from "@tanstack/react-router";
import { SectionPage } from "@/components/qms/section-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/help")({
  head: () => pageMeta("المساعدة والدعم"),
  component: Help,
});
function Help() {
  return (
    <SectionPage
      title="المساعدة والدعم"
      description="دليل استخدام نظام إدارة الجودة."
      reports={false}
    />
  );
}
