import { createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { pageMeta } from "@/lib/page-meta";
import { claimSingleSession, verifySingleSession } from "@/lib/session-lock";

const SESSION_KEY = "chloride_qms_main_session_v1";
const SHARED_PASSWORD = "12345678";

const CHLORIDE_LOGO_SRC = "/chloridelogo.jpg";
const QA_LOGO_SRC = "/qalogo.jpg";

type RoleType = "manager" | "supervisor" | "inspector";

type TeamMember = {
  username: string;
  email: string;
  name: string;
  title: string;
  role: RoleType;
  sap?: string;
};

type ActiveSession = TeamMember & {
  loggedInAt: string;
};

const TEAM_MEMBERS: TeamMember[] = [
  {
    username: "mohamed.ramadan",
    email: "mohamed.ramadan@chloride-qms.local",
    name: "محمد رمضان",
    title: "مدير الجودة",
    role: "manager",
  },
  {
    username: "abdelrahman.basyouni",
    email: "abdelrahman.basyouni@chloride-qms.local",
    name: "عبدالرحمن بسيوني",
    title: "مشرف عام الجودة",
    role: "supervisor",
  },
  {
    username: "mohamed.hatem",
    email: "mohamed.hatem@chloride-qms.local",
    name: "محمد حاتم",
    title: "مشرف الجودة",
    role: "supervisor",
  },
  {
    username: "ahmed.abdeen",
    email: "ahmed.abdeen@chloride-qms.local",
    name: "أحمد عابدين",
    title: "مشرف الجودة",
    role: "supervisor",
  },
  {
    username: "ibrahim.samy",
    email: "ibrahim.samy@chloride-qms.local",
    name: "إبراهيم سامي",
    title: "مشرف الجودة",
    role: "supervisor",
  },
  {
    sap: "179",
    username: "ragab.fadel",
    email: "ragab.fadel.179@chloride-qms.local",
    name: "رجب علي فضل",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1463",
    username: "ahmed.salem",
    email: "ahmed.salem.1463@chloride-qms.local",
    name: "أحمد سالم",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "125",
    username: "samy.nada",
    email: "samy.nada.125@chloride-qms.local",
    name: "سامي ندا",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "32",
    username: "yasser.sayed",
    email: "yasser.sayed.32@chloride-qms.local",
    name: "ياسر سيد",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1318",
    username: "mohamed.shenawy",
    email: "mohamed.shenawy.1318@chloride-qms.local",
    name: "محمد سعيد الشناوي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1289",
    username: "abdelaziz.mamdouh",
    email: "abdelaziz.mamdouh.1289@chloride-qms.local",
    name: "عبد العزيز ممدوح",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1277",
    username: "ahmed.belal",
    email: "ahmed.belal.1277@chloride-qms.local",
    name: "أحمد بلال عبد الجليل",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "103",
    username: "mohamed.taha",
    email: "mohamed.taha.103@chloride-qms.local",
    name: "محمد طه",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "210",
    username: "mostafa.ismail",
    email: "mostafa.ismail.210@chloride-qms.local",
    name: "مصطفى إسماعيل",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "237",
    username: "ayman.farouk",
    email: "ayman.farouk.237@chloride-qms.local",
    name: "أيمن فاروق",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "105",
    username: "wagih.moussa",
    email: "wagih.moussa.105@chloride-qms.local",
    name: "وجيه موسى",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1311",
    username: "mahmoud.alatfy",
    email: "mahmoud.alatfy.1311@chloride-qms.local",
    name: "محمود محمد العطفي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "117",
    username: "tarek.ahmed",
    email: "tarek.ahmed.117@chloride-qms.local",
    name: "طارق أحمد",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1319",
    username: "youssef.sayed",
    email: "youssef.sayed.1319@chloride-qms.local",
    name: "يوسف سيد",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "81",
    username: "saeed.abdelnaby",
    email: "saeed.abdelnaby.81@chloride-qms.local",
    name: "سعيد عبد النبي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "300",
    username: "hany.badry",
    email: "hany.badry.300@chloride-qms.local",
    name: "هاني بدري",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1290",
    username: "mahmoud.zahran",
    email: "mahmoud.zahran.1290@chloride-qms.local",
    name: "محمود أحمد زهران",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "148",
    username: "mohamed.elshafei",
    email: "mohamed.elshafei.148@chloride-qms.local",
    name: "محمد الشافعي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "272",
    username: "mohamed.ali",
    email: "mohamed.ali.272@chloride-qms.local",
    name: "محمد علي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "62",
    username: "maged.shaheen",
    email: "maged.shaheen.62@chloride-qms.local",
    name: "ماجد شاهين",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1226",
    username: "mohamed.fawzy",
    email: "mohamed.fawzy.1226@chloride-qms.local",
    name: "محمد فوزي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "98",
    username: "ayman.abdelhafeez",
    email: "ayman.abdelhafeez.98@chloride-qms.local",
    name: "أيمن عبد الحفيظ",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "158",
    username: "mohamed.ismail",
    email: "mohamed.ismail.158@chloride-qms.local",
    name: "محمد إسماعيل",
    title: "مفتش الجودة",
    role: "inspector",
  },
];

export const Route = createFileRoute("/")({
  head: () => pageMeta("CHLORIDE QMS — تسجيل الدخول"),
  component: IndexPage,
});

const boxStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 22,
  boxSizing: "border-box",
  boxShadow: "0 14px 30px rgba(0, 0, 0, 0.28)",
};

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  fontSize: 14,
  boxSizing: "border-box",
};

function goToReports() {
  if (typeof window !== "undefined") {
    window.location.replace("/reports/new");
  }
}

function IndexPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [chlorideOk, setChlorideOk] = useState(true);
  const [qaOk, setQaOk] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ActiveSession | null;
          if (parsed && parsed.username) {
            const isValid = await verifySingleSession(parsed.username);
            if (!active) return;
            if (isValid) {
              goToReports();
              return;
            }
            localStorage.removeItem(SESSION_KEY);
            setError("تم فتح هذا الحساب من جهاز أو متصفح آخر.");
          }
        }
      } catch {
        // تجاهل أخطاء التخزين
      }
      if (active) setCheckingSession(false);
    }

    void checkExistingSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    const userKey = identifier.trim().toLowerCase();
    const member = TEAM_MEMBERS.find(
      (m) =>
        m.email.toLowerCase() === userKey || m.username.toLowerCase() === userKey
    );
    if (!member || password.trim() !== SHARED_PASSWORD) {
      setError("بيانات الدخول غير صحيحة أو الحساب غير مسجل.");
      return;
    }

    setSubmitting(true);
    try {
      await claimSingleSession(member.username);
      const nextSession: ActiveSession = {
        ...member,
        loggedInAt: new Date().toISOString(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      setError("");
      goToReports();
    } catch {
      setError("تعذر تثبيت الجلسة، حاول مرة أخرى.");
      setSubmitting(false);
    }
  }

  if (checkingSession) {
    return null;
  }

  return (
    <div
      dir="rtl"
      style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg, #071327 0%, #1b225c 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <form
        onSubmit={handleLogin}
        style={{ ...boxStyle, maxWidth: 420, width: "100%" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: "10px 14px",
            borderRadius: 12,
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            marginBottom: 16,
          }}
        >
          {chlorideOk ? (
            <img
              src={CHLORIDE_LOGO_SRC}
              alt="CHLORIDE"
              onError={() => setChlorideOk(false)}
              style={{
                height: 34,
                width: "auto",
                objectFit: "contain",
                display: "block",
              }}
            />
          ) : (
            <span style={{ fontWeight: 900, fontSize: 15, color: "#1b225c" }}>
              CHLORIDE
            </span>
          )}

          <span style={{ width: 1, height: 26, background: "#cbd5e1" }} />

          {qaOk ? (
            <img
              src={QA_LOGO_SRC}
              alt="QA"
              onError={() => setQaOk(false)}
              style={{
                height: 34,
                width: "auto",
                objectFit: "contain",
                display: "block",
              }}
            />
          ) : (
            <span style={{ fontWeight: 900, fontSize: 15, color: "#16a34a" }}>
              QA
            </span>
          )}
        </div>

        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 900,
              color: "#1b225c",
            }}
          >
            CHLORIDE QMS
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: "#64748b" }}>
            تسجيل الدخول لنظام إدارة الجودة
          </p>
        </div>

        {error ? (
          <div
            style={{
              marginBottom: 12,
              padding: 10,
              borderRadius: 10,
              background: "#fef2f2",
              color: "#991b1b",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {error}
          </div>
        ) : null}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="text"
            dir="ltr"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="البريد الإلكتروني أو اسم المستخدم"
            style={inputStyle}
          />
          <input
            type="password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور"
            style={inputStyle}
          />
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "11px 14px",
              borderRadius: 10,
              border: "none",
              background: "#1b225c",
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 800,
              cursor: submitting ? "wait" : "pointer",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? "جاري الدخول..." : "دخول"}
          </button>
        </div>

        <div
          style={{
            marginTop: 14,
            fontSize: 12,
            color: "#64748b",
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <Lock size={14} />
          <span>الدخول بالحسابات المعتمدة فقط</span>
        </div>
      </form>
    </div>
  );
}
