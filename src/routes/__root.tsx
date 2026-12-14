import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ShieldCheck,
  ClipboardCheck,
  SearchCheck,
  LogOut,
  UserPlus,
  Trash2,
  Users,
  Lock,
} from "lucide-react";

import appCss from "../styles.css?url";
import { AppShell } from "../components/qms/shell";
import { reportLovableError } from "../lib/lovable-error-reporting";

const SESSION_KEY = "chloride_qms_session_v2";
const ACCOUNTS_KEY = "chloride_qms_accounts_v2";

export type UserRole = "manager" | "supervisor" | "inspector";

export type AccountRecord = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  active: boolean;
};

export type SessionUser = {
  email: string;
  name: string;
  role: UserRole;
};

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    badgeBg: string;
    bannerBg: string;
    borderColor: string;
    summary: string;
    quickLinks: { label: string; to: string }[];
    canManageCatalog: boolean;
    canManageAccounts: boolean;
    canApproveReports: boolean;
  }
> = {
  manager: {
    label: "مدير",
    badgeBg: "bg-amber-100 text-amber-900 border-amber-300",
    bannerBg: "bg-amber-50/90",
    borderColor: "border-amber-200",
    summary: "واجهة الإدارة والمتابعة الشاملة: مراجعة التقارير، العيوب الحرجة، واعتماد القرارات.",
    quickLinks: [
      { label: "لوحة المدير", to: "/manager" },
      { label: "التقارير", to: "/reports" },
      { label: "العيوب والمشاكل", to: "/issues" },
      { label: "الإعدادات", to: "/settings" },
    ],
    canManageCatalog: true,
    canManageAccounts: true,
    canApproveReports: true,
  },
  supervisor: {
    label: "مشرف جودة",
    badgeBg: "bg-sky-100 text-sky-900 border-sky-300",
    bannerBg: "bg-sky-50/90",
    borderColor: "border-sky-200",
    summary: "واجهة الإشراف والورديات: إضافة وتعديل الطرازات والعيوب، متابعة الفحص والحجز.",
    quickLinks: [
      { label: "تقرير فحص جديد", to: "/reports/new" },
      { label: "تقارير الفحص", to: "/reports" },
      { label: "العيوب", to: "/issues" },
      { label: "لوحة المدير", to: "/manager" },
    ],
    canManageCatalog: true,
    canManageAccounts: false,
    canApproveReports: false,
  },
  inspector: {
    label: "مفتش جودة",
    badgeBg: "bg-emerald-100 text-emerald-900 border-emerald-300",
    bannerBg: "bg-emerald-50/90",
    borderColor: "border-emerald-200",
    summary: "واجهة الفحص الميداني: تسجيل بنود الفحص اليومي، اختيار الطراز والعيب، وتوثيق الملاحظات.",
    quickLinks: [
      { label: "شاشة المفتش", to: "/inspector" },
      { label: "تقرير فحص جديد", to: "/reports/new" },
      { label: "العيوب", to: "/issues" },
    ],
    canManageCatalog: false,
    canManageAccounts: false,
    canApproveReports: false,
  },
};

// عدّل أو أضف الحسابات التي تصدرها أنت هنا (لا يوجد تسجيل ذاتي من الخارج)
const INITIAL_ACCOUNTS: Record<string, AccountRecord> = {
  "manager@chloride.com": {
    email: "manager@chloride.com",
    password: "111",
    name: "مدير الجودة",
    role: "manager",
    active: true,
  },
  "supervisor@chloride.com": {
    email: "supervisor@chloride.com",
    password: "222",
    name: "مشرف الوردية",
    role: "supervisor",
    active: true,
  },
  "inspector@chloride.com": {
    email: "inspector@chloride.com",
    password: "333",
    name: "مفتش الفحص",
    role: "inspector",
    active: true,
  },
};

function loadAccounts(): Record<string, AccountRecord> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return INITIAL_ACCOUNTS;
    const parsed = JSON.parse(raw) as Record<string, AccountRecord>;
    return Object.keys(parsed).length > 0 ? parsed : INITIAL_ACCOUNTS;
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

function saveAccounts(accounts: Record<string, AccountRecord>) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          الصفحة غير موجودة أو تم نقلها
        </h2>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" }, { error });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          حدث خطأ أثناء تحميل الصفحة
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          جرّب إعادة المحاولة أو العودة للصفحة الرئيسية.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            إعادة المحاولة
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

function SplashScreen() {
  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f172a] text-white"
    >
      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-3xl border-2 border-[#38bdf8] bg-[#0f172a] shadow-lg">
        <span className="text-2xl font-extrabold tracking-wider text-white">QMS</span>
        <span className="text-[10px] font-bold tracking-widest text-[#38bdf8]">
          CHLORIDE
        </span>
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-wide">CHLORIDE QMS</h1>
      <p className="mt-2 text-sm text-slate-300">نظام إدارة الجودة لكلوريد مصر</p>
      <div className="mt-8 h-1.5 w-40 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full w-2/3 animate-pulse rounded-full bg-[#38bdf8]" />
      </div>
    </div>
  );
}

function LoginScreen({ onLogin }: { onLogin: (user: SessionUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const key = email.trim().toLowerCase();
    const accounts = loadAccounts();
    const record = accounts[key];

    if (!record || record.password !== password) {
      setError("بيانات الدخول غير صحيحة أو الحساب غير موجود");
      return;
    }

    if (!record.active) {
      setError("هذا الحساب موقوف، تواصل مع الإدارة");
      return;
    }

    setError("");
    onLogin({
      email: record.email,
      name: record.name,
      role: record.role,
    });
  }

  return (
    <div
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[#0f172a] px-4 py-10 text-slate-900"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-[#38bdf8] bg-[#0f172a]">
            <span className="text-lg font-extrabold text-white">QMS</span>
            <span className="text-[8px] font-bold tracking-wider text-[#38bdf8]">
              CHLORIDE
            </span>
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">CHLORIDE QMS</h1>
          <p className="mt-1 text-xs text-slate-500">
            الدخول مقتصر على الحسابات المعتمدة من الإدارة
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="qms-login-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              البريد الإلكتروني أو كود الحساب
            </label>
            <input
              id="qms-login-email"
              type="text"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@chloride.com"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0f172a]"
            />
          </div>

          <div>
            <label
              htmlFor="qms-login-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              كلمة المرور
            </label>
            <div className="relative">
              <input
                id="qms-login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pl-14 text-sm outline-none focus:border-[#0f172a]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 left-2.5 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                {showPassword ? "إخفاء" : "إظهار"}
              </button>
            </div>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0f172a] py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            دخول
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-500">
          <Lock size={13} />
          <span>لا يوجد إنشاء حساب ذاتي — اطلب حسابك من المسؤول</span>
        </div>
      </div>
    </div>
  );
}

function RoleIcon({ role }: { role: UserRole }) {
  if (role === "manager") return <ShieldCheck size={18} />;
  if (role === "supervisor") return <ClipboardCheck size={18} />;
  return <SearchCheck size={18} />;
}

function AccountManagerModal({
  onClose,
  currentEmail,
}: {
  onClose: () => void;
  currentEmail: string;
}) {
  const [accounts, setAccounts] = useState<Record<string, AccountRecord>>(() =>
    loadAccounts()
  );
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("inspector");
  const [message, setMessage] = useState("");

  function updateAll(next: Record<string, AccountRecord>) {
    setAccounts(next);
    saveAccounts(next);
  }

  function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    const cleanName = newName.trim();
    const cleanEmail = newEmail.trim().toLowerCase();
    const cleanPass = newPassword.trim();

    if (!cleanName || !cleanEmail || !cleanPass) {
      setMessage("أدخل الاسم والإيميل وكلمة المرور.");
      return;
    }

    const next: Record<string, AccountRecord> = {
      ...accounts,
      [cleanEmail]: {
        email: cleanEmail,
        password: cleanPass,
        name: cleanName,
        role: newRole,
        active: true,
      },
    };

    updateAll(next);
    setNewName("");
    setNewEmail("");
    setNewPassword("");
    setMessage(`تم حفظ حساب ${cleanName} (${ROLE_META[newRole].label}).`);
  }

  function handleToggleActive(targetEmail: string) {
    if (targetEmail === currentEmail) {
      setMessage("لا يمكنك إيقاف حسابك الحالي.");
      return;
    }
    const target = accounts[targetEmail];
    if (!target) return;
    const next = {
      ...accounts,
      [targetEmail]: { ...target, active: !target.active },
    };
    updateAll(next);
  }

  function handleDelete(targetEmail: string) {
    if (targetEmail === currentEmail) {
      setMessage("لا يمكنك حذف حسابك الحالي.");
      return;
    }
    const next = { ...accounts };
    delete next[targetEmail];
    updateAll(next);
  }

  const list = Object.values(accounts);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <Users size={20} />
            <h2 className="text-base font-bold">إدارة الحسابات والصلاحيات</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-3 py-1 text-xs font-semibold hover:bg-slate-100"
          >
            إغلاق
          </button>
        </div>

        <form onSubmit={handleCreateAccount} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="اسم الموظف"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="البريد الإلكتروني للحساب"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="كلمة المرور التي ستعطيها له"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserRole)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="manager">مدير</option>
            <option value="supervisor">مشرف جودة</option>
            <option value="inspector">مفتش جودة</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f172a] py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <UserPlus size={16} />
            حفظ الحساب وإصداره
          </button>
        </form>

        {message ? (
          <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
            {message}
          </p>
        ) : null}

        <div className="mt-5 space-y-2">
          <h3 className="text-xs font-bold text-slate-500">
            الحسابات الحالية ({list.length})
          </h3>
          {list.map((acc) => (
            <div
              key={acc.email}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
            >
              <div>
                <div className="font-bold text-slate-900">
                  {acc.name}{" "}
                  <span
                    className={`mr-1 inline-block rounded-full border px-2 py-0.5 text-[11px] ${
                      ROLE_META[acc.role].badgeBg
                    }`}
                  >
                    {ROLE_META[acc.role].label}
                  </span>
                </div>
                <div className="mt-0.5 text-slate-500">
                  الحساب: {acc.email} — كلمة السر: {acc.password}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleActive(acc.email)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold ${
                    acc.active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
                >
                  {acc.active ? "نشط" : "موقوف"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(acc.email)}
                  aria-label={`حذف ${acc.email}`}
                  className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RoleWorkspaceHeader({
  user,
  onLogout,
  onOpenAccounts,
}: {
  user: SessionUser;
  onLogout: () => void;
  onOpenAccounts: () => void;
}) {
  const meta = ROLE_META[user.role];

  return (
    <div
      dir="rtl"
      className={`mx-auto mt-3 max-w-6xl rounded-2xl border px-4 py-3 shadow-xs ${meta.bannerBg} ${meta.borderColor}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${meta.badgeBg}`}
          >
            <RoleIcon role={user.role} />
            واجهة {meta.label}
          </span>
          <span className="text-sm font-bold text-slate-900">{user.name}</span>
          <span className="hidden text-xs text-slate-500 sm:inline">({user.email})</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {meta.quickLinks.map((ql) => (
            <Link
              key={ql.to}
              to={ql.to}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {ql.label}
            </Link>
          ))}

          {meta.canManageAccounts ? (
            <button
              type="button"
              onClick={onOpenAccounts}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Users size={14} />
              إدارة الحسابات
            </button>
          ) : null}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut size={14} />
            خروج
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs text-slate-700">{meta.summary}</p>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CHLORIDE QMS" },
      { name: "description", content: "نظام إدارة الجودة لكلوريد مصر" },
      { name: "author", content: "Chloride Egypt" },
      { property: "og:title", content: "CHLORIDE QMS" },
      { property: "og:description", content: "نظام إدارة الجودة لكلوريد مصر" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0f172a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Chloride QMS" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ("serviceWorker" in navigator) {
                window.addEventListener("load", () => {
                  navigator.serviceWorker.register("/sw.js").catch(() => {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [showAccountsModal, setShowAccountsModal] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SessionUser;
        if (parsed && ROLE_META[parsed.role]) {
          setUser(parsed);
        }
      }
    } catch {
      // تجاهل أي خطأ في قراءة الجلسة المحفوظة
    }

    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, []);

  function handleLogin(sessionUser: SessionUser) {
    setUser(sessionUser);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    } catch {
      // تجاهل أي خطأ في التخزين المحلي
    }
  }

  function handleLogout() {
    setUser(null);
    setShowAccountsModal(false);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // تجاهل أي خطأ في مسح الجلسة
    }
  }

  if (showSplash) {
    return <SplashScreen />;
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AppShell>
        <RoleWorkspaceHeader
          user={user}
          onLogout={handleLogout}
          onOpenAccounts={() => setShowAccountsModal(true)}
        />
        <Outlet />
      </AppShell>
      {showAccountsModal && ROLE_META[user.role].canManageAccounts ? (
        <AccountManagerModal
          onClose={() => setShowAccountsModal(false)}
          currentEmail={user.email}
        />
      ) : null}
    </QueryClientProvider>
  );
}
