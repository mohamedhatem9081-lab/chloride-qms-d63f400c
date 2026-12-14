import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router";
import {
  ClipboardList,
  Plus,
  Trash2,
  Camera,
  Save,
  Send,
  Settings2,
  TrendingUp,
  AlertTriangle,
  BarChart3,
  Download,
  CalendarCheck,
  Edit3,
  Users,
  LogOut,
  Lock,
  LayoutGrid,
} from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CHLORIDE QMS — نظام إدارة الجودة" },
    ],
  }),
  component: RootDocument,
});

const SESSION_KEY = "chloride_qms_main_session_v1";
const MODELS_KEY = "chloride_qms_models_v2";
const DEFECTS_KEY = "chloride_qms_defects_v2";
const REPORTS_KEY = "chloride_qms_reports_v2";
const WEEKLY_ATTENDANCE_KEY = "chloride_qms_weekly_attendance_v1";

const SHARED_PASSWORD = "12345678";

// تبدأ قائمة الطرازات فاضية تماماً ويضيفها المشرفون
const DEFAULT_MODELS: string[] = [];

const DEFAULT_DEFECTS: string[] = [
  "عيب شحن / ضعف جهد",
  "تسريب حمض أو شروخ في الصندوق",
  "عيب أقطاب / لحام داخلي",
  "عيب ليبل أو ترميز / مظهر خارجي",
  "بطارية مرتجعة تحتاج فحص تفصيلي",
];

const SHIFTS = ["الوردية الأولى", "الوردية الثانية", "الوردية الثالثة"] as const;
type ShiftName = (typeof SHIFTS)[number];

const SHORT_SHIFT_LABELS: Record<ShiftName, string> = {
  "الوردية الأولى": "و1",
  "الوردية الثانية": "و2",
  "الوردية الثالثة": "و3",
};

const WEEK_DAYS = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
] as const;
type WeekDayName = (typeof WEEK_DAYS)[number];

type CellStatus = "" | "حاضر" | "غياب" | "إجازة";
const CELL_STATUS_OPTIONS: CellStatus[] = ["", "حاضر", "غياب", "إجازة"];

type RoleType = "manager" | "supervisor" | "inspector";

type HallName =
  | "صالة التجميع"
  | "صالة الشحن"
  | "صالة التصنيع"
  | "قسم التغليف";

const HALLS: HallName[] = [
  "صالة التجميع",
  "صالة الشحن",
  "صالة التصنيع",
  "قسم التغليف",
];

type QualityTeamMember = {
  username: string;
  email: string;
  name: string;
  title: string;
  role: RoleType;
  sap?: string;
};

type ActiveSession = {
  username: string;
  email: string;
  name: string;
  title: string;
  role: RoleType;
  loggedInAt: string;
};

const QUALITY_MANAGERS: QualityTeamMember[] = [
  {
    username: "mohamed.ramadan",
    email: "mohamed.ramadan@chloride-qms.local",
    name: "محمد رمضان",
    title: "مدير الجودة",
    role: "manager",
  },
];

const QUALITY_SUPERVISORS: QualityTeamMember[] = [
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
];

const INSPECTOR_DIRECTORY: QualityTeamMember[] = [
  { sap: "179", username: "ragab.fadel", email: "ragab.fadel.179@chloride-qms.local", name: "رجب علي فضل", title: "مفتش الجودة", role: "inspector" },
  { sap: "1463", username: "ahmed.salem", email: "ahmed.salem.1463@chloride-qms.local", name: "أحمد سالم", title: "مفتش الجودة", role: "inspector" },
  { sap: "125", username: "samy.nada", email: "samy.nada.125@chloride-qms.local", name: "سامي ندا", title: "مفتش الجودة", role: "inspector" },
  { sap: "32", username: "yasser.sayed", email: "yasser.sayed.32@chloride-qms.local", name: "ياسر سيد", title: "مفتش الجودة", role: "inspector" },
  { sap: "1318", username: "mohamed.shantoury", email: "mohamed.shantoury.1318@chloride-qms.local", name: "محمد سعيد الشناوي", title: "مفتش الجودة", role: "inspector" },
  { sap: "1289", username: "abdelaziz.mamdouh", email: "abdelaziz.mamdouh.1289@chloride-qms.local", name: "عبد العزيز ممدوح", title: "مفتش الجودة", role: "inspector" },
  { sap: "1277", username: "ahmed.belal", email: "ahmed.belal.1277@chloride-qms.local", name: "أحمد بلال عبد الجليل", title: "مفتش الجودة", role: "inspector" },
  { sap: "103", username: "mohamed.taha", email: "mohamed.taha.103@chloride-qms.local", name: "محمد طه", title: "مفتش الجودة", role: "inspector" },
  { sap: "210", username: "mostafa.ismail", email: "mostafa.ismail.210@chloride-qms.local", name: "مصطفى إسماعيل", title: "مفتش الجودة", role: "inspector" },
  { sap: "237", username: "ayman.farouk", email: "ayman.farouk.237@chloride-qms.local", name: "أيمن فاروق", title: "مفتش الجودة", role: "inspector" },
  { sap: "105", username: "wagih.moussa", email: "wagih.moussa.105@chloride-qms.local", name: "وجيه موسى", title: "مفتش الجودة", role: "inspector" },
  { sap: "1311", username: "mahmoud.alatfy", email: "mahmoud.alatfy.1311@chloride-qms.local", name: "محمود محمد العطفي", title: "مفتش الجودة", role: "inspector" },
  { sap: "117", username: "tarek.ahmed", email: "tarek.ahmed.117@chloride-qms.local", name: "طارق أحمد", title: "مفتش الجودة", role: "inspector" },
  { sap: "1319", username: "youssef.sayed", email: "youssef.sayed.1319@chloride-qms.local", name: "يوسف سيد", title: "مفتش الجودة", role: "inspector" },
  { sap: "81", username: "saeed.abdelnaby", email: "saeed.abdelnaby.81@chloride-qms.local", name: "سعيد عبد النبي", title: "مفتش الجودة", role: "inspector" },
  { sap: "300", username: "hany.badry", email: "hany.badry.300@chloride-qms.local", name: "هاني بدري", title: "مفتش الجودة", role: "inspector" },
  { sap: "1290", username: "mahmoud.zahran", email: "mahmoud.zahran.1290@chloride-qms.local", name: "محمود أحمد زهران", title: "مفتش الجودة", role: "inspector" },
  { sap: "148", username: "mohamed.elshafei", email: "mohamed.elshafei.148@chloride-qms.local", name: "محمد الشافعي", title: "مفتش الجودة", role: "inspector" },
  { sap: "272", username: "mohamed.ali", email: "mohamed.ali.272@chloride-qms.local", name: "محمد علي", title: "مفتش الجودة", role: "inspector" },
  { sap: "62", username: "maged.shaheen", email: "maged.shaheen.62@chloride-qms.local", name: "ماجد شاهين", title: "مفتش الجودة", role: "inspector" },
  { sap: "1226", username: "mohamed.fawzy", email: "mohamed.fawzy.1226@chloride-qms.local", name: "محمد فوزي", title: "مفتش الجودة", role: "inspector" },
  { sap: "98", username: "ayman.abdelhafeez", email: "ayman.abdelhafeez.98@chloride-qms.local", name: "أيمن عبد الحفيظ", title: "مفتش الجودة", role: "inspector" },
  { sap: "158", username: "mohamed.ismail", email: "mohamed.ismail.158@chloride-qms.local", name: "محمد إسماعيل", title: "مفتش الجودة", role: "inspector" },
];

const ALL_QUALITY_MEMBERS: QualityTeamMember[] = [
  ...QUALITY_MANAGERS,
  ...QUALITY_SUPERVISORS,
  ...INSPECTOR_DIRECTORY,
];

type InspectionItem = {
  id: string;
  hall: HallName;
  model: string;
  line: string;
  machine: string;
  defect: string;
  scrap: string;
  scrapCount: string;
  goodOutput: string;
  hold: string;
  quantity: string;
  critical: boolean;
  notes: string;
  holdDetails: string;
  photoNames: string[];
};

type SavedReport = {
  id: string;
  status: "draft" | "submitted";
  date: string;
  shift: ShiftName;
  area: HallName;
  createdBy: string;
  createdByUsername: string;
  createdByRole: RoleType;
  items: InspectionItem[];
  savedAt: string;
  updatedAt?: string;
};

type WeeklyAttendanceGrid = Record<string, CellStatus>;

type FlattenedRow = InspectionItem & {
  date: string;
  shift: string;
  hall: HallName;
  createdBy: string;
  scrapTypeLabel: string;
  numericScrap: number;
  numericGood: number;
  numericQty: number;
};

const cardStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 18,
  marginBottom: 18,
  boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
  boxSizing: "border-box",
};

const kpiCardStyle: CSSProperties = {
  flex: "1 1 180px",
  minWidth: 0,
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 12,
  background: "#f8fafc",
  boxSizing: "border-box",
};

const fieldBoxStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  flex: "1 1 220px",
  minWidth: 0,
  fontSize: 13,
  fontWeight: 700,
  color: "#1e293b",
};

const inputControlStyle: CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  background: "#ffffff",
  color: "#0f172a",
  fontSize: 14,
  fontWeight: 500,
  boxSizing: "border-box",
};

const secondaryBtnStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  padding: "8px 13px",
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  background: "#f8fafc",
  color: "#0f172a",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

const primaryBtnStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  padding: "10px 16px",
  borderRadius: 10,
  border: "1px solid #0f172a",
  background: "#0f172a",
  color: "#ffffff",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

function parseNum(val?: string): number {
  if (!val) return 0;
  const match = String(val).match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function getRowScrapNumber(item: InspectionItem): number {
  const countVal = parseNum(item.scrapCount);
  if (countVal > 0) return countVal;
  return parseNum(item.scrap);
}

function getScrapTypeLabel(item: InspectionItem): string {
  const rawScrap = (item.scrap || "").trim();
  const isPureNumber = rawScrap !== "" && /^\d+(\.\d+)?$/.test(rawScrap);
  if (rawScrap && !isPureNumber) return rawScrap;
  if (item.defect && item.defect.trim()) return item.defect.trim();
  return "توالف غير مصنفة";
}

function formatScrapRate(scrap: number, baseVolume: number): string {
  if (scrap <= 0 || baseVolume <= 0) return "0.0%";
  const rate = (scrap / (scrap + baseVolume)) * 100;
  return `${rate.toFixed(1)}%`;
}

function buildWelcomeMessage(session: ActiveSession): string {
  const hour = new Date(session.loggedInAt || Date.now()).getHours();
  const isMorning = hour < 12;
  if (session.role === "manager") {
    return isMorning
      ? `يا صباح الخير ياريس — أهلاً بك يا أستاذ ${session.name} (${session.title})`
      : `يا مساء الخير ياريس — أهلاً بك يا أستاذ ${session.name} (${session.title})`;
  }
  return `أهلاً بك يا ${session.name} (${session.title})`;
}

function cellKey(username: string, day: WeekDayName, shift: ShiftName): string {
  return `${username}__${day}__${shift}`;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function createEmptyItem(
  hall: HallName,
  defaultModel = "",
  defaultDefect = ""
): InspectionItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    hall,
    model: defaultModel,
    line: "",
    machine: "",
    defect: defaultDefect,
    scrap: "",
    scrapCount: "",
    goodOutput: "",
    hold: "",
    quantity: "",
    critical: false,
    notes: "",
    holdDetails: "",
    photoNames: [],
  };
