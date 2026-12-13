import { createFileRoute } from "@tanstack/react-router";
import { SectionPage } from "@/components/qms/section-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/issues")({
  head: () => pageMeta("العيوب الحرجة"),
  component: Issues,
});
function Issues() {
  return (
    <SectionPage
      title="العيوب الحرجة"
      description="متابعة الحالات الحرجة ومشكلات الجودة غير المحسومة."
      reports={false}
    />
  );
}
