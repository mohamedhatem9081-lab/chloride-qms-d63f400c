import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  ShieldAlert,
  UsersRound,
  History,
  Settings2,
  ChevronLeft,
  Bell,
  Search,
  Menu,
  X,
  HelpCircle,
  LogIn,
  Factory,
  ChevronDown,
} from "lucide-react";
import { Brand } from "./brand";

const navigation = [
  { to: "/", name: "لوحة التحكم", icon: LayoutDashboard },
  { to: "/reports", name: "تقارير الفحص", icon: ClipboardList },
  { to: "/issues", name: "العيوب الحرجة", icon: ShieldAlert },
  { to: "/team", name: "فريق الجودة", icon: UsersRound },
  { to: "/audit", name: "سجل النشاط", icon: History },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    setOpen(false);
    setNotifications(false);
  }, [pathname]);
  if (pathname === "/login") return children;
  const roleName =
    pathname === "/inspector"
      ? "مفتش الجودة"
      : pathname === "/manager"
        ? "مدير الجودة"
        : "مشرف الجودة";
  return (
    <div className="app-shell" dir="rtl">
      {open && (
        <button
          className="mobile-scrim"
          aria-label="إغلاق القائمة"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <Brand />
          <button
            className="icon-button mobile-only"
            aria-label="إغلاق التنقل"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="company">
          <span className="company-icon">
            <Factory size={21} />
          </span>
          <div>
            <strong>كلورايد مصر</strong>
            <small>قطاع تصنيع البطاريات</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <p className="nav-label">مساحة العمل</p>
        <nav aria-label="التنقل الرئيسي">
          {navigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-item ${(item.to === "/" ? ["/", "/inspector", "/manager"].includes(pathname) : pathname === item.to) ? "nav-active" : ""}`}
            >
              <item.icon size={19} />
              <span>{item.name}</span>
              {item.to === "/issues" && <span className="nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-lower">
          <p className="nav-label">النظام</p>
          <Link to="/settings" className="nav-item">
            <Settings2 size={19} />
            <span>الإعدادات</span>
          </Link>
          <Link to="/help" className="nav-item">
            <HelpCircle size={19} />
            <span>المساعدة والدعم</span>
          </Link>
        </div>
        <div className="sidebar-note">
          <span className="quality-seal">
            <ShieldAlert size={22} />
          </span>
          <strong>الجودة مسؤوليتنا جميعًا</strong>
          <p>
            كل فحص يصنع فرقًا.
            <br />
            معًا نحو جودة أفضل.
          </p>
          <span className="note-line" />
        </div>
        <div className="sidebar-user">
          <span className="avatar">ج</span>
          <div>
            <strong>{roleName}</strong>
            <small>معاينة مساحة العمل</small>
          </div>
          <Link to="/login" aria-label="تسجيل الدخول">
            <LogIn size={18} />
          </Link>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            {ready && (
              <button
                className="icon-button mobile-only"
                aria-label="فتح القائمة"
                onClick={() => setOpen(true)}
              >
                <Menu size={22} />
              </button>
            )}
            <span>مساحة العمل</span>
            <ChevronLeft size={14} />
            <strong>نظام إدارة الجودة</strong>
          </div>
          <div className="topbar-actions">
            <span className="topbar-label" dir="ltr">
              CHLORIDE EGYPT
            </span>
            <span className="topbar-divider" />
            <div className="notification-wrap">
              <button
                className="icon-button"
                aria-label="الإشعارات"
                aria-expanded={notifications}
                onClick={() => setNotifications(!notifications)}
              >
                <Bell size={20} />
                <span className="notification-dot" />
              </button>
              {notifications && (
                <div className="notification-panel">
                  <strong>الإشعارات</strong>
                  <p>ستظهر الإشعارات بعد الاتصال بقاعدة البيانات.</p>
                </div>
              )}
            </div>
            <span className="avatar avatar-light">ج</span>
          </div>
        </header>
        <main>{children}</main>
        <footer className="app-footer">
          <span>© CHLORIDE QMS · نظام إدارة الجودة</span>
          <span>
            صُمم لجودة تدوم <span className="footer-dot" />
          </span>
        </footer>
      </div>
    </div>
  );
}

export function ConnectionNotice() {
  return (
    <div className="connection-notice">
      <span className="status-dot" />
      <span>
        <strong>معاينة الواجهة</strong>
        <span className="notice-divider">|</span>بانتظار الاتصال بقاعدة بيانات Supabase الحالية. لا
        توجد بيانات فعلية معروضة.
      </span>
      <span className="preview-label" dir="ltr">
        UI PREVIEW
      </span>
    </div>
  );
}

export function SearchField() {
  return (
    <div className="search-field">
      <Search size={17} />
      <input
        aria-label="البحث في التقارير"
        placeholder="ابحث برقم التقرير أو اسم المفتش..."
        disabled
        title="متاح بعد الاتصال بقاعدة البيانات"
      />
    </div>
  );
}
