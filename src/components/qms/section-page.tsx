import { Link } from "@tanstack/react-router";
import { ClipboardList, ArrowLeft, Database, Plus } from "lucide-react";
import { ConnectionNotice } from "./shell";

export function SectionPage({
  title,
  description,
  reports = false,
}: {
  title: string;
  description: string;
  reports?: boolean;
}) {
  return (
    <div className="page-content">
      <ConnectionNotice />
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span /> CHLORIDE QUALITY MANAGEMENT
          </div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {reports && (
          <Link to="/reports/new" className="primary-button">
            <Plus size={18} />
            تقرير فحص جديد
          </Link>
        )}
      </div>
      <section className="panel section-empty">
        <span className="large-empty-icon">
          {reports ? <ClipboardList size={35} /> : <Database size={35} />}
        </span>
        <h2>مساحة جاهزة لبياناتك</h2>
        <p>ستظهر {title} بعد الاتصال بقاعدة بيانات Supabase الحالية وفحص صلاحيات الوصول.</p>
        <p className="section-empty-note">
          لم يتم إنشاء أو تعديل أي بيانات. هذه معاينة للواجهة فقط.
        </p>
        <Link to="/" className="text-link">
          العودة إلى لوحة التحكم <ArrowLeft size={16} />
        </Link>
      </section>
    </div>
  );
}
