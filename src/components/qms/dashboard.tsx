import { Link } from "@tanstack/react-router";
import {
  ArrowUpLeft,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  CircleAlert,
  ShieldAlert,
  Plus,
  ArrowLeft,
  ChartNoAxesCombined,
  SlidersHorizontal,
  FileSearch,
  CircleCheck,
  Clock3,
  Factory,
} from "lucide-react";
import { ConnectionNotice, SearchField } from "./shell";

export type DashboardRole = "supervisor" | "inspector" | "manager";
const areas = [
  "صالة التصنيع",
  "صالة التجميع",
  "صالة الشحن",
  "المخزن الجاهز",
  "مخزن الخامات",
  "التعبئة والتغليف",
];
const metrics = [
  {
    label: "إجمالي تقارير الفحص",
    english: "TOTAL REPORTS",
    icon: ClipboardList,
    tone: "blue",
    subtitle: "جميع تقارير الفحص خلال الفترة",
  },
  {
    label: "إجمالي العيوب",
    english: "TOTAL DEFECTS",
    icon: CircleAlert,
    tone: "amber",
    subtitle: "العيوب المسجلة في تقارير الفحص",
  },
  {
    label: "العيوب الحرجة",
    english: "CRITICAL DEFECTS",
    icon: ShieldAlert,
    tone: "red",
    subtitle: "حالات تستدعي المراجعة والمتابعة",
  },
  {
    label: "التقارير المقدمة",
    english: "SUBMITTED REPORTS",
    icon: ClipboardCheck,
    tone: "green",
    subtitle: "تقارير مكتملة وجاهزة للمراجعة",
  },
];

export function Dashboard({ dashboardRole: role }: { dashboardRole: DashboardRole }) {
  const inspector = role === "inspector";
  return (
    <div className="page-content">
      <ConnectionNotice />
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span /> QUALITY AT EVERY STEP
          </div>
          <h1>
            {inspector
              ? "لوحة المفتش"
              : role === "manager"
                ? "نظرة تنفيذية على الجودة"
                : "لوحة التحكم"}
          </h1>
          <p>
            {inspector
              ? "مساحة عملك اليومية لفحص الجودة ومتابعة تقاريرك."
              : "نظرة شاملة على أداء الجودة، تقارير الفحص ومؤشرات الإنتاج."}
          </p>
        </div>
        <div className="heading-actions">
          <div className="period-control">
            <CalendarDays size={17} />
            <span>الفترة الحالية</span>
            <ChevronDown size={14} />
          </div>
          {role !== "manager" && (
            <Link className="primary-button" to="/reports/new">
              <Plus size={18} />
              تقرير فحص جديد
            </Link>
          )}
        </div>
      </div>
      <div className="role-strip">
        <div>
          <span className="role-indicator" />
          <span>
            معاينة لوحة{" "}
            {inspector ? "مفتش الجودة" : role === "manager" ? "مدير الجودة" : "مشرف الجودة"}
          </span>
          {role === "manager" && <span className="readonly">للقراءة فقط</span>}
        </div>
        <nav aria-label="معاينة الأدوار">
          <Link to="/" className={role === "supervisor" ? "role-selected" : ""}>
            المشرف
          </Link>
          <Link to="/inspector" className={inspector ? "role-selected" : ""}>
            المفتش
          </Link>
          <Link to="/manager" className={role === "manager" ? "role-selected" : ""}>
            المدير
          </Link>
        </nav>
      </div>
      <section className="metrics-grid" aria-label="مؤشرات الجودة">
        {metrics.map((metric) => (
          <article className="metric-card" key={metric.label}>
            <div className="metric-top">
              <span>{metric.label}</span>
              <span className={`metric-icon tone-${metric.tone}`}>
                <metric.icon size={21} />
              </span>
            </div>
            <div className="metric-value">
              —<span>بانتظار البيانات</span>
            </div>
            <div className="metric-bottom">
              <small>{metric.subtitle}</small>
              <ArrowUpLeft size={15} />
            </div>
          </article>
        ))}
      </section>
      <div className="charts-grid">
        <section className="panel trend-panel">
          <div className="panel-heading">
            <div>
              <h2>اتجاهات العيوب</h2>
              <p>متابعة العيوب المسجلة على مدار الوقت</p>
            </div>
            <span className="subtle-chip">
              نظرة عامة <ChartNoAxesCombined size={15} />
            </span>
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-blue" />
              إجمالي العيوب
            </span>
            <span>
              <i className="legend-red" />
              العيوب الحرجة
            </span>
          </div>
          <div className="empty-chart">
            <div className="chart-y">
              <span>100</span>
              <span>75</span>
              <span>50</span>
              <span>25</span>
              <span>0</span>
            </div>
            <div className="chart-grid">
              <span />
              <span />
              <span />
              <span />
              <span />
              <div className="chart-empty-label">
                <ChartNoAxesCombined size={27} />
                <strong>الصورة الكاملة تبدأ ببياناتك</strong>
                <small>ستظهر اتجاهات الجودة بعد الاتصال</small>
              </div>
            </div>
          </div>
          <div className="chart-x">
            <span>بداية الفترة</span>
            <span>منتصف الفترة</span>
            <span>نهاية الفترة</span>
          </div>
        </section>
        <section className="panel areas-panel">
          <div className="panel-heading">
            <div>
              <h2>التقارير حسب منطقة العمل</h2>
              <p>توزيع أنشطة الفحص في المصنع</p>
            </div>
            <Factory size={19} className="muted-icon" />
          </div>
          <div className="area-list">
            {areas.map((area, index) => (
              <div className="area-row" key={area}>
                <div>
                  <span className={`area-dot area-dot-${index}`} />
                  {area}
                  <span>—</span>
                </div>
                <div className="area-track" />
              </div>
            ))}
          </div>
          <div className="panel-footnote">
            <span className="status-dot" />
            ستُحتسب المؤشرات من تقاريرك الفعلية
          </div>
        </section>
      </div>
      <section className="panel reports-panel">
        <div className="panel-heading">
          <div>
            <h2>
              {inspector ? "تقاريري الأخيرة" : "أحدث تقارير الفحص"}
              <span className="section-tag">التقارير</span>
            </h2>
            <p>
              {inspector
                ? "تابع مسوداتك والتقارير التي قدمتها"
                : "آخر التقارير المقدمة من فريق مراقبة الجودة"}
            </p>
          </div>
          <Link to="/reports" className="text-link">
            عرض جميع التقارير <ArrowLeft size={16} />
          </Link>
        </div>
        <div className="table-toolbar">
          <SearchField />
          <button className="filter-button" disabled title="متاح بعد الاتصال">
            <SlidersHorizontal size={16} />
            تصفية التقارير
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "رقم التقرير",
                  "المفتش",
                  "التاريخ",
                  "الوردية",
                  "منطقة العمل",
                  "العيوب",
                  "الحالة",
                ].map((name) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={7}>
                  <div className="table-empty">
                    <span className="empty-icon">
                      <FileSearch size={26} />
                    </span>
                    <strong>تقاريرك ستظهر هنا</strong>
                    <p>اتصل بقاعدة البيانات الحالية لعرض تقارير الفحص ومتابعتها.</p>
                    <span className="empty-badge">لا يتم عرض بيانات تجريبية</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>بانتظار الاتصال بقاعدة البيانات</span>
          <span>— تقرير</span>
        </div>
      </section>
      <div className="bottom-grid">
        <section className="panel shifts-panel">
          <div className="panel-heading">
            <div>
              <h2>التقارير حسب الوردية</h2>
              <p>تغطية الفحص خلال يوم العمل</p>
            </div>
            <Clock3 size={19} className="muted-icon" />
          </div>
          <div className="shift-grid">
            {["الوردية الأولى", "الوردية الثانية", "الوردية الثالثة"].map((shift, index) => (
              <div key={shift}>
                <span className="shift-number">0{index + 1}</span>
                <strong>{shift}</strong>
                <span className="shift-value">
                  — <small>تقرير</small>
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="quality-callout">
          <span className="callout-icon">
            <CircleCheck size={24} />
          </span>
          <div>
            <h2>من الفحص إلى التحسين المستمر</h2>
            <p>رصد دقيق. متابعة فعالة. جودة نثق بها.</p>
            <Link to="/issues">
              متابعة مشكلات الجودة <ArrowLeft size={16} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
