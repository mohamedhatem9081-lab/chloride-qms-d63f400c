import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, ArrowLeft, ShieldCheck, BatteryCharging } from "lucide-react";
import { Brand } from "@/components/qms/brand";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/login")({
  head: () => pageMeta("تسجيل الدخول"),
  component: Login,
});
function Login() {
  const [show, setShow] = useState(false);
  return (
    <div className="login-page" dir="rtl">
      <section className="login-story">
        <Brand />
        <div className="login-story-content">
          <span className="story-pill">
            <ShieldCheck size={17} />
            الجودة في كل خطوة
          </span>
          <h1>
            جودة تصنع الثقة.
            <br />
            <span>كل يوم.</span>
          </h1>
          <p>
            من أول فحص إلى آخر بطارية،
            <br />
            نعمل معًا لنبني جودة تدوم.
          </p>
          <div className="battery-art" aria-hidden="true">
            <BatteryCharging size={130} strokeWidth={0.8} />
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="login-story-footer">
          <span>CHLORIDE EGYPT</span>
          <span>QUALITY MANAGEMENT SYSTEM</span>
        </div>
      </section>
      <section className="login-form-side">
        <Link to="/" className="login-back">
          معاينة لوحة التحكم <ArrowLeft size={17} />
        </Link>
        <div className="login-form-wrap">
          <span className="login-lock">
            <LockKeyhole size={24} />
          </span>
          <h2>مرحبًا بعودتك</h2>
          <p>سجّل الدخول إلى نظام إدارة الجودة</p>
          <form onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="email">البريد الإلكتروني</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              dir="ltr"
              required
            />
            <label htmlFor="password">كلمة المرور</label>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                placeholder="أدخل كلمة المرور"
                required
              />
              <button
                type="button"
                aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            <div className="login-connection">
              <span className="status-dot" />
              تسجيل الدخول متوقف لحين ربط Supabase الحالي.
            </div>
            <button className="primary-button login-submit" type="submit" disabled>
              تسجيل الدخول <ArrowLeft size={18} />
            </button>
          </form>
          <div className="login-secure">
            <ShieldCheck size={17} />
            دخول آمن وفق صلاحيات حسابك
          </div>
        </div>
        <footer>© CHLORIDE QMS · كلورايد مصر</footer>
      </section>
    </div>
  );
}
