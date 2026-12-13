import { createFileRoute } from "@tanstack/react-router";
import { SectionPage } from "@/components/qms/section-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/audit")({
  head: () => pageMeta("سجل النشاط"),
  component: Audit,
});
function Audit() {
  return (
    <SectionPage
      title="سجل النشاط"
      description="تاريخ الفحص والتعديلات في مكان واحد."
      reports={false}
    />
  );
}
