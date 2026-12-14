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
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AppShell } from "../components/qms/shell";
import { reportLovableError } from "../lib/lovable-error-reporting";

const SESSION_KEY = "chloride_qms_session_v1";
const USERS_KEY = "chloride_qms_users_v1";

type StoredUser = {
  email: string;
  password: string;
  name: string;
  role: string;
};

type SessionUser = {
  email: string;
  name: string;
  role: string;
};

const DEFAULT_USERS: Record<string, StoredUser> = {
  admin: {
    email: "admin",
    password: "1234",
    name: "مشرف الجودة",
    role: "مدير النظام",
  },
};

function loadUsers(): Record<string, StoredUser> {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return DEFAULT_USERS;
    const parsed = JSON.parse(raw) as Record<string, StoredUser>;
    return { ...DEFAULT_USERS, ...parsed };
  } catch {
    return DEFAULT_USERS;
  }
}

function saveUsers(users: Record<string, StoredUser>) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // تجاهل أي خطأ في التخزين المحلي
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
  const [mode, setMode] = useState<"login" | "register">("login");
  const [users, setUsers] = useState<Record<string, StoredUser>>(() => loadUsers());

  const [name, setName] = useState("");
  const [role, setRole] = useState("فني جودة");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  function switchMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setError("");
    setSuccessMsg("");
  }

  function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    const key = email.trim().toLowerCase();
    const currentUsers = loadUsers();
    setUsers(currentUsers);
    const record = currentUsers[key];

    if (!record || record.password !== password) {
      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      setSuccessMsg("");
      return;
    }

    setError("");
    onLogin({
      email: record.email,
      name: record.name,
      role: record.role,
    });
  }

  function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanRole = role.trim() || "مستخدم";

    if (!cleanName) {
      setError("من فضلك اكتب الاسم الكامل");
      return;
    }

    if (!cleanEmail) {
      setError("من فضلك اكتب البريد الإلكتروني");
      return;
    }

    if (password.length < 4) {
      setError("كلمة المرور يجب أن تكون 4 أحرف أو أرقام على الأقل");
      return;
    }

    if (users[cleanEmail]) {
      setError("هذا البريد الإلكتروني مسجّل بالفعل، جرّب تسجيل الدخول");
      return;
    }

    const newUser: StoredUser = {
      email: cleanEmail,
      password,
      name: cleanName,
      role: cleanRole,
    };

    const updated = { ...users, [cleanEmail]: newUser };
    setUsers(updated);
    saveUsers(updated);

    setError("");
    setSuccessMsg("تم إنشاء الحساب بنجاح، جاري الدخول...");
    onLogin({
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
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
            {mode === "login"
              ? "تسجيل الدخول إلى نظام إدارة الجودة"
              : "إنشاء حساب جديد للوصول إلى النظام"}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`rounded-lg py-2 transition ${
              mode === "login"
                ? "bg-[#0f172a] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            تسجيل دخول
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`rounded-lg py-2 transition ${
              mode === "register"
                ? "bg-[#0f172a] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            حساب جديد
          </button>
        </div>

        <form
          onSubmit={mode === "login" ? handleLoginSubmit : handleRegisterSubmit}
          className="mt-5 space-y-4"
        >
          {mode === "register" ? (
            <>
              <div>
                <label
                  htmlFor="qms-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  الاسم الكامل
                </label>
                <input
                  id="qms-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: محمد حاتم"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0f172a]"
                />
              </div>

              <div>
                <label
                  htmlFor="qms-role"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  المسمى الوظيفي / القسم
                </label>
                <input
                  id="qms-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="مثال: مشرف جودة"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0f172a]"
                />
              </div>
            </>
          ) : null}

          <div>
            <label
              htmlFor="qms-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              البريد الإلكتروني
            </label>
            <input
              id="qms-email"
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
              htmlFor="qms-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              كلمة المرور
            </label>
            <div className="relative">
              <input
                id="qms-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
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

          {successMsg ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {successMsg}
            </p>
          ) : null}

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0f172a] py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {mode === "login" ? "دخول" : "إنشاء الحساب والدخول"}
          </button>
        </form>
      </div>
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved) as SessionUser);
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
        <Outlet />
      </AppShell>
      <button
        type="button"
        onClick={handleLogout}
        title="تسجيل الخروج"
        className="fixed bottom-4 left-4 z-40 rounded-full border border-slate-300 bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-md backdrop-blur hover:bg-slate-100"
      >
        خروج ({user.name})
      </button>
    </QueryClientProvider>
  );
}
