import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { Eye, EyeOff, LockKeyhole, ArrowLeft, ShieldCheck, BatteryCharging } from "lucide-react";
import { pageMeta } from "@/lib/page-meta";
import { claimSingleSession } from "@/lib/session-lock";

export const Route = createFileRoute("/login")({
  head: () => pageMeta("تسجيل الدخول"),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return;

    setSubmitting(true);
    try {
      await claimSingleSession(cleanEmail);
      await navigate({ to: "/" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page" dir="rtl">
      <section className="login-story">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            backgroundColor: "#ffffff",
            padding: "10px 18px",
            borderRadius: "12px",
            width: "fit-content",
          }}
        >
          <img
            src="/chloridelogo.jpg"
            alt="Chloride Logo"
            style={{ height: "34px", objectFit: "contain" }}
          />
          <span style={{ width: "1px", height: "24px", backgroundColor: "#cbd5e1" }} />
          <img
            src="/qalogo.jpg"
            alt="QA Logo"
            style={{ height: "34px", objectFit: "contain" }}
          />
        </div>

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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              marginBottom: "14px",
            }}
          >
            <img
              src="/chloridelogo.jpg"
              alt="Chloride Logo"
              style={{ height: "32px", objectFit: "contain" }}
            />
            <span style={{ width: "1px", height: "22px", backgroundColor: "#e2e8f0" }} />
            <img
              src="/qalogo.jpg"
              alt="QA Logo"
              style={{ height: "32px", objectFit: "contain" }}
            />
          </div>

          <span className="login-lock">
            <LockKeyhole size={24} />
          </span>
          <h2>مرحبًا بعودتك</h2>
          <p>سجّل الدخول إلى نظام إدارة الجودة</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="email">البريد الإلكتروني</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
              نظام الجلسة الواحدة مفعّل عبر Supabase.
            </div>
            <button
              className="primary-button login-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "جاري الدخول..." : "تسجيل الدخول"} <ArrowLeft size={18} />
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
