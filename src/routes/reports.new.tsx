import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Plus, ArrowLeft, Camera, Save, Send } from "lucide-react";
import { ConnectionNotice } from "@/components/qms/shell";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/reports/new")({
  head: () => pageMeta("تقرير فحص جديد"),
  component: NewReport,
});
function NewReport() {
  return (
    <div className="page-content">
      <ConnectionNotice />
      <Link to="/reports" className="text-link">
        تقارير الفحص <ArrowLeft size={16} />
      </Link>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span /> DAILY QUALITY INSPECTION
          </div>
          <h1>تقرير فحص جديد</h1>
          <p>سجّل ملاحظات الفحص اليومي بدقة ووضوح.</p>
        </div>
        <span className="subtle-chip">معاينة النموذج</span>
      </div>
      <section className="panel report-form">
        <div className="panel-heading">
          <h2>
            <ClipboardList size={20} />
            بيانات التقرير
          </h2>
        </div>
        <fieldset disabled>
          <div className="form-grid">
            <label>
              تاريخ التقرير
              <input type="date" />
            </label>
            <label>
              الوردية
              <select defaultValue="">
                <option value="">اختر الوردية</option>
                <option>الوردية الأولى</option>
                <option>الوردية الثانية</option>
                <option>الوردية الثالثة</option>
              </select>
            </label>
            <label>
              منطقة العمل
              <select defaultValue="">
                <option value="">اختر منطقة العمل</option>
                {[
                  "صالة التصنيع",
                  "صالة التجميع",
                  "صالة الشحن",
                  "المخزن الجاهز",
                  "مخزن الخامات",
                  "التعبئة والتغليف",
                ].map((area) => (
                  <option key={area}>{area}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-section-title">
            <h2>بنود الفحص</h2>
            <button className="filter-button" type="button">
              <Plus size={16} />
              إضافة بند
            </button>
          </div>
          <div className="inspection-item">
            <div className="form-grid">
              <label>
                الماكينة
                <input placeholder="اسم أو رقم الماكينة" />
              </label>
              <label>
                موديل البطارية
                <input placeholder="موديل البطارية" />
              </label>
              <label className="checkbox-label">
                <input type="checkbox" />
                عيب حرج
              </label>
            </div>
            <label>
              ملاحظات الفحص
              <textarea rows={3} placeholder="وصف الملاحظة أو العيب..." />
            </label>
            <label>
              تفاصيل الحجز
              <textarea rows={2} placeholder="الكمية المحجوزة والإجراء المتخذ..." />
            </label>
            <button type="button" className="photo-upload">
              <Camera size={22} />
              <span>إرفاق صور العيوب</span>
              <small>متاح بعد ربط التخزين الحالي وفحص الصلاحيات</small>
            </button>
          </div>
          <div className="form-actions">
            <span>الحفظ والإرسال متوقفان حتى الاتصال</span>
            <button type="button" className="filter-button">
              <Save size={17} />
              حفظ كمسودة
            </button>
            <button type="button" className="primary-button">
              <Send size={17} />
              تقديم التقرير
            </button>
          </div>
        </fieldset>
      </section>
    </div>
  );
}
