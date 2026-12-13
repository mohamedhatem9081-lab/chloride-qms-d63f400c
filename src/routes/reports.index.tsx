import { createFileRoute } from "@tanstack/react-router";
import { SectionPage } from "@/components/qms/section-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/reports/")({
  head: () => pageMeta("تقارير الفحص"),
  component: Reports,
});
function Reports() {
  return (
    <SectionPage
      title="تقارير الفحص"
      description="استعرض تقارير الجودة وتابع حالة كل تقرير."
      reports={true}
    />
  );
}
