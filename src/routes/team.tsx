import { createFileRoute } from "@tanstack/react-router";
import { SectionPage } from "@/components/qms/section-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/team")({
  head: () => pageMeta("فريق الجودة"),
  component: Team,
});
function Team() {
  return (
    <SectionPage
      title="فريق الجودة"
      description="إدارة المفتشين ومراجعة صلاحيات فريق العمل."
      reports={false}
    />
  );
}
