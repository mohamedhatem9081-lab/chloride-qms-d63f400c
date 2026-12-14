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
  LayoutGrid,
  FilePlus2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import appCss from "../styles.css?url";
import { AppShell } from "../components/qms/shell";
import { reportLovableError } from "../lib/lovable-error-reporting";

const SESSION_KEY = "chloride_qms_session_v5";
const ACCOUNTS_KEY = "chloride_qms_accounts_v5";
const MODELS_KEY = "chloride_qms_models_v1";
const DEFECTS_KEY = "chloride_qms_defects_v1";
const REPORTS_KEY = "chloride_qms_reports_v1";
const DEFAULT_PASS = "12345678";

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

// ============================================================================
// الحسابات المعتمدة (المدير / المشرفون / المفتشون) — كلمة المرور الافتراضية: 12345678
// ============================================================================
const INITIAL_ACCOUNTS: Record<string, AccountRecord> = {
  // حساب المدير
  "mohamed.ramadan@chloride.com": {
    email: "mohamed.ramadan@chloride.com",
    password: DEFAULT_PASS,
    name: "محمد رمضان",
    role: "manager",
    active: true,
  },

  // حسابات المشرفين
  "mohamed.hatem@chloride.com": {
    email: "mohamed.hatem@chloride.com",
    password: DEFAULT_PASS,
    name: "محمد حاتم",
    role: "supervisor",
    active: true,
  },
  "abdelrahman.basyouni@chloride.com": {
    email: "abdelrahman.basyouni@chloride.com",
    password: DEFAULT_PASS,
    name: "عبدالرحمن بسيوني",
    role: "supervisor",
    active: true,
  },
  "ahmed.abdeen@chloride.com": {
    email: "ahmed.abdeen@chloride.com",
    password: DEFAULT_PASS,
    name: "أحمد عابدين",
    role: "supervisor",
    active: true,
  },

  // حسابات المفتشين
  "samy.nada@chloride.com": {
    email: "samy.nada@chloride.com",
    password: DEFAULT_PASS,
    name: "سامي ندا",
    role: "inspector",
    active: true,
  },
  "yasser.sayed@chloride.com": {
    email: "yasser.sayed@chloride.com",
    password: DEFAULT_PASS,
    name: "ياسر سيد",
    role: "inspector",
    active: true,
  },
};

function loadAccounts(): Record<string, AccountRecord> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return INITIAL_ACCOUNTS;
    const parsed = JSON.parse(raw) as Record<string, AccountRecord>;
    return { ...parsed, ...INITIAL_ACCOUNTS };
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

function getLocalStats() {
  try {
    const modelsRaw = localStorage.getItem(MODELS_KEY);
    const defectsRaw = localStorage.getItem(DEFECTS_KEY);
    const reportsRaw = localStorage.getItem(REPORTS_KEY);

    const modelsCount = modelsRaw ? (JSON.parse(modelsRaw) as unknown[]).length : 3;
    const defectsCount = defectsRaw ? (JSON.parse(defectsRaw) as unknown[]).length : 5;
    const reports = reportsRaw
      ? (JSON.parse(reportsRaw) as { status?: string; items?: { critical?: boolean }[] }[])
      : [];

    const totalReports = reports.length;
    const submittedReports = reports.filter((r) => r.status === "submitted").length;
    const criticalItems = reports.reduce(
      (acc, r) =>
        acc + (Array.isArray(r.items) ? r.items.filter((i) => i.critical).length : 0),
      0
    );

    return { modelsCount, defectsCount, totalReports, submittedReports, criticalItems };
  } catch {
    return {
      modelsCount: 3,
      defectsCount: 5,
      totalReports: 0,
      submittedReports: 0,
      criticalItems: 0,
    };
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
      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      return;
    }

    if (!record.active) {
      setError("هذا الحساب موقوف، تواصل مع المدير");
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
            تسجيل الدخول بالحساب المخصص لك من الإدارة
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="qms-login-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              البريد الإلكتروني
            </label>
            <input
              id="qms-login-email"
              type="email"
              autoComplete="email"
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
                placeholder="12345678"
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
          <span>الحسابات تصدر من الإدارة فقط ولا يوجد تسجيل ذاتي</span>
        </div>
      </div>
    </div>
  );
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
  const [newPassword, setNewPassword] = useState(DEFAULT_PASS);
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
    const cleanPass = newPassword.trim() || DEFAULT_PASS;

    if (!cleanName || !cleanEmail) {
      setMessage("أدخل الاسم والإيميل.");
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
    setNewPassword(DEFAULT_PASS);
    const roleArabic =
      newRole === "manager" ? "مدير" : newRole === "supervisor" ? "مشرف" : "مفتش";
    setMessage(`تم حفظ حساب ${cleanName} (${roleArabic}).`);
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
            <h2 className="text-base font-bold">إدارة حسابات المدير والمشرفين والمفتشين</h2>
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
            placeholder="الاسم"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="البريد الإلكتروني"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="12345678"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserRole)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="manager">مدير</option>
            <option value="supervisor">مشرف</option>
            <option value="inspector">مفتش</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f172a] py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <UserPlus size={16} />
            إضافة الحساب
          </button>
        </form>

        {message ? (
          <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
            {message}
          </p>
        ) : null}

        <div className="mt-5 space-y-2">
          <h3 className="text-xs font-bold text-slate-500">
            الحسابات المسجلة ({list.length})
          </h3>
          {list.map((acc) => {
            const roleText =
              acc.role === "manager"
                ? "مدير"
                : acc.role === "supervisor"
                ? "مشرف"
                : "مفتش";
            return (
              <div
                key={acc.email}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {acc.name} —{" "}
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-800">
                      {roleText}
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-500">
                    {acc.email} | كلمة السر: {acc.password}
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
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// واجهة المدير (محمد رمضان)
// ============================================================================
function ManagerPortal({
  user,
  onLogout,
  onOpenAccounts,
  showFullSystem,
  onToggleFullSystem,
}: {
  user: SessionUser;
  onLogout: () => void;
  onOpenAccounts: () => void;
  showFullSystem: boolean;
  onToggleFullSystem: () => void;
}) {
  const stats = getLocalStats();

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-amber-500/30 bg-slate-900/90 px-4 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/20 text-amber-300">
              <ShieldCheck size={22} />
            </div>
            <div>
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                واجهة المدير
              </span>
              <h1 className="mt-1 text-base font-bold">{user.name}</h1>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAccounts}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Users size={15} />
              إدارة الحسابات
            </button>
            <button
              type="button"
              onClick={onToggleFullSystem}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <LayoutGrid size={15} />
              {showFullSystem ? "إخفاء صفحات النظام" : "فتح صفحات النظام"}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/50 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/50"
            >
              <LogOut size={15} />
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="text-xs text-slate-400">إجمالي التقارير</div>
            <div className="mt-1 text-2xl font-extrabold text-amber-300">
              {stats.totalReports}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="text-xs text-slate-400">تقارير مقدّمة</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-400">
              {stats.submittedReports}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="text-xs text-slate-400">بنود عيوب حرجة</div>
            <div className="mt-1 text-2xl font-extrabold text-rose-400">
              {stats.criticalItems}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="text-xs text-slate-400">الطرازات / العيوب المسجلة</div>
            <div className="mt-1 text-2xl font-extrabold text-sky-400">
              {stats.modelsCount} / {stats.defectsCount}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/manager"
            className="rounded-xl border border-amber-400/30 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            لوحة المدير التفصيلية
          </Link>
          <Link
            to="/reports"
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold hover:bg-slate-800"
          >
            سجل التقارير
          </Link>
          <Link
            to="/issues"
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold hover:bg-slate-800"
          >
            متابعة العيوب
          </Link>
          <Link
            to="/settings"
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold hover:bg-slate-800"
          >
            الإعدادات
          </Link>
        </div>

        {showFullSystem ? (
          <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-xl">
            <AppShell>
              <Outlet />
            </AppShell>
          </div>
        ) : null}
      </main>
    </div>
  );
}

// ============================================================================
// واجهة المشرفين (محمد حاتم، عبدالرحمن بسيوني، أحمد عابدين)
// ============================================================================
function SupervisorPortal({
  user,
  onLogout,
  showFullSystem,
  onToggleFullSystem,
}: {
  user: SessionUser;
  onLogout: () => void;
  showFullSystem: boolean;
  onToggleFullSystem: () => void;
}) {
  const stats = getLocalStats();

  return (
    <div dir="rtl" className="min-h-screen bg-sky-950 text-white">
      <header className="border-b border-sky-400/30 bg-sky-900/80 px-4 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/40 bg-sky-400/20 text-sky-200">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <span className="rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                واجهة المشرف
              </span>
              <h1 className="mt-1 text-base font-bold">{user.name}</h1>
              <p className="text-xs text-sky-200/80">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/reports/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
            >
              <FilePlus2 size={15} />
              إدارة الطرازات والعيوب وتقرير جديد
            </Link>
            <button
              type="button"
              onClick={onToggleFullSystem}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-700 bg-sky-950 px-3.5 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-800"
            >
              <LayoutGrid size={15} />
              {showFullSystem ? "إخفاء صفحات النظام" : "فتح صفحات النظام"}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/60"
            >
              <LogOut size={15} />
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-sky-800 bg-sky-900/60 p-4">
            <div className="flex items-center gap-2 text-xs text-sky-200">
              <CheckCircle2 size={15} />
              <span>الطرازات المتاحة للفحص</span>
            </div>
            <div className="mt-1 text-2xl font-extrabold">{stats.modelsCount}</div>
          </div>
          <div className="rounded-2xl border border-sky-800 bg-sky-900/60 p-4">
            <div className="flex items-center gap-2 text-xs text-sky-200">
              <AlertTriangle size={15} />
              <span>أنواع العيوب المسجلة</span>
            </div>
            <div className="mt-1 text-2xl font-extrabold">{stats.defectsCount}</div>
          </div>
          <div className="rounded-2xl border border-sky-800 bg-sky-900/60 p-4">
            <div className="text-xs text-sky-200">التقارير المسجلة</div>
            <div className="mt-1 text-2xl font-extrabold">{stats.totalReports}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/reports/new"
            className="rounded-xl border border-sky-300/40 bg-sky-400/20 px-4 py-2 text-xs font-bold text-sky-100 hover:bg-sky-400/30"
          >
            تقرير فحص جديد + الطرازات والعيوب
          </Link>
          <Link
            to="/reports"
            className="rounded-xl border border-sky-700 bg-sky-900/50 px-4 py-2 text-xs font-semibold hover:bg-sky-800"
          >
            تقارير الفحص
          </Link>
          <Link
            to="/issues"
            className="rounded-xl border border-sky-700 bg-sky-900/50 px-4 py-2 text-xs font-semibold hover:bg-sky-800"
          >
            العيوب
          </Link>
        </div>

        {showFullSystem ? (
          <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-xl">
            <AppShell>
              <Outlet />
            </AppShell>
          </div>
        ) : null}
      </main>
    </div>
  );
}

// ============================================================================
// واجهة المفتشين (سامي ندا، ياسر سيد)
// ============================================================================
function InspectorPortal({
  user,
  onLogout,
  showFullSystem,
  onToggleFullSystem,
}: {
  user: SessionUser;
  onLogout: () => void;
  showFullSystem: boolean;
  onToggleFullSystem: () => void;
}) {
  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-emerald-200 bg-emerald-700 px-4 py-4 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <SearchCheck size={22} />
            </div>
            <div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                واجهة المفتش
              </span>
              <h1 className="mt-1 text-base font-bold">{user.name}</h1>
              <p className="text-xs text-emerald-100">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/reports/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
            >
              <FilePlus2 size={15} />
              بدء تقرير فحص جديد
            </Link>
            <button
              type="button"
              onClick={onToggleFullSystem}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              <LayoutGrid size={15} />
              {showFullSystem ? "إخفاء النموذج" : "فتح شاشة الفحص"}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-emerald-900/60 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-950"
            >
              <LogOut size={15} />
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-emerald-900">
            مهام المفتش اليومية
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            سجّل بيانات الفحص والماكينة والطراز والعيب والملاحظات والحجز بدقة.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/reports/new"
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              تقرير فحص جديد
            </Link>
            <Link
              to="/inspector"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              صفحة المفتش
            </Link>
          </div>
        </div>

        {showFullSystem ? (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <AppShell>
              <Outlet />
            </AppShell>
          </div>
        ) : null}
      </main>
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
  const [showFullSystem, setShowFullSystem] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SessionUser;
        if (
          parsed &&
          (parsed.role === "manager" ||
            parsed.role === "supervisor" ||
            parsed.role === "inspector")
        ) {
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
      {user.role === "manager" ? (
        <ManagerPortal
          user={user}
          onLogout={handleLogout}
          onOpenAccounts={() => setShowAccountsModal(true)}
          showFullSystem={showFullSystem}
          onToggleFullSystem={() => setShowFullSystem((prev) => !prev)}
        />
      ) : user.role === "supervisor" ? (
        <SupervisorPortal
          user={user}
          onLogout={handleLogout}
          showFullSystem={showFullSystem}
          onToggleFullSystem={() => setShowFullSystem((prev) => !prev)}
        />
      ) : (
        <InspectorPortal
          user={user}
          onLogout={handleLogout}
          showFullSystem={showFullSystem}
          onToggleFullSystem={() => setShowFullSystem((prev) => !prev)}
        />
      )}

      {showAccountsModal && user.role === "manager" ? (
        <AccountManagerModal
          onClose={() => setShowAccountsModal(false)}
          currentEmail={user.email}
        />
      ) : null}
    </QueryClientProvider>
  );
}
