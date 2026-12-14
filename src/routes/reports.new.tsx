import { createFileRoute, Link } from "@tanstack/react-router";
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
  Home,
  Maximize2,
  X,
} from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { pageMeta } from "@/lib/page-meta";

const MODELS_KEY = "chloride_qms_models_v2";
const DEFECTS_KEY = "chloride_qms_defects_v2";
const REPORTS_KEY = "chloride_qms_reports_v2";
const WEEKLY_ATTENDANCE_KEY = "chloride_qms_weekly_attendance_v1";

const SESSION_KEYS = [
  "chloride_qms_main_session_v1",
  "chloride_qms_session_v8",
  "chloride_qms_public_session_v1",
];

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

type TeamProfile = {
  username: string;
  email: string;
  name: string;
  title: string;
  role: RoleType;
  sap?: string;
};

type ActiveUser = {
  username: string;
  email: string;
  name: string;
  title: string;
  role: RoleType;
  loggedInAt: string;
};

const QUALITY_MANAGERS: TeamProfile[] = [
  {
    username: "mohamed.ramadan",
    email: "mohamed.ramadan@chloride-qms.local",
    name: "محمد رمضان",
    title: "مدير الجودة",
    role: "manager",
  },
];

const QUALITY_SUPERVISORS: TeamProfile[] = [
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

const INSPECTOR_DIRECTORY: TeamProfile[] = [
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

const ALL_PROFILES: TeamProfile[] = [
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

export const Route = createFileRoute("/reports/new")({
  head: () => pageMeta("تقارير الفحص والتوالف — كلورايد"),
  component: ReportsNewPage,
});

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

function resolveSessionUser(): ActiveUser {
  const fallback: ActiveUser = {
    username: "inspector",
    email: "inspector@chloride.com",
    name: "مفتش الجودة",
    title: "مفتش الجودة",
    role: "inspector",
    loggedInAt: new Date().toISOString(),
  };

  try {
    const keysToCheck = [...SESSION_KEYS, ...Object.keys(localStorage)];
    for (const key of keysToCheck) {
      const raw = localStorage.getItem(key);
      if (!raw || !raw.startsWith("{")) continue;
      const parsed = JSON.parse(raw);
      const candidate = parsed?.user || parsed?.session || parsed;
      if (!candidate || (!candidate.email && !candidate.name && !candidate.username)) {
        continue;
      }

      const emailLower = String(candidate.email || "").trim().toLowerCase();
      const usernameLower = String(candidate.username || "").trim().toLowerCase();
      const matched = ALL_PROFILES.find(
        (p) =>
          (emailLower && p.email.toLowerCase() === emailLower) ||
          (usernameLower && p.username.toLowerCase() === usernameLower)
      );

      if (matched) {
        return {
          username: matched.username,
          email: candidate.email || matched.email,
          name: candidate.name || matched.name,
          title: candidate.title || matched.title,
          role: candidate.role || matched.role,
          loggedInAt: candidate.loggedInAt || new Date().toISOString(),
        };
      }

      return {
        username: candidate.username || emailLower.split("@")[0] || "inspector",
        email: candidate.email || "",
        name: candidate.name || "مفتش الجودة",
        title: candidate.title || "مفتش الجودة",
        role: candidate.role || "inspector",
        loggedInAt: candidate.loggedInAt || new Date().toISOString(),
      };
    }
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }

  return fallback;
}

function buildWelcomeMessage(user: ActiveUser): string {
  const hour = new Date(user.loggedInAt || Date.now()).getHours();
  const isMorning = hour < 12;
  if (user.role === "manager") {
    return isMorning
      ? `يا صباح الخير ياريس — أهلاً بك يا أستاذ ${user.name} (${user.title})`
      : `يا مساء الخير ياريس — أهلاً بك يا أستاذ ${user.name} (${user.title})`;
  }
  return `أهلاً بك يا ${user.name} (${user.title})`;
}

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

function cellKey(username: string, day: WeekDayName, shift: ShiftName): string {
  return `${username}__${day}__${shift}`;
}

function computeInspectorSummary(
  insp: TeamProfile,
  grid: WeeklyAttendanceGrid
) {
  let presentShifts = 0;
  let absentShifts = 0;
  let leaveShifts = 0;
  let doubleDays = 0;

  WEEK_DAYS.forEach((day) => {
    let presentInDay = 0;
    SHIFTS.forEach((shift) => {
      const val = grid[cellKey(insp.username, day, shift)] || "";
      if (val === "حاضر") {
        presentShifts += 1;
        presentInDay += 1;
      } else if (val === "غياب") {
        absentShifts += 1;
      } else if (val === "إجازة") {
        leaveShifts += 1;
      }
    });
    if (presentInDay >= 2) {
      doubleDays += 1;
    }
  });

  return { presentShifts, absentShifts, leaveShifts, doubleDays };
}

function exportAttendanceSheet(grid: WeeklyAttendanceGrid) {
  const headers: string[] = ["اسم المفتش", "الوظيفة"];
  WEEK_DAYS.forEach((day) => {
    SHIFTS.forEach((shift) => {
      headers.push(`${day} - ${shift}`);
    });
  });
  headers.push("إجمالي الحضور", "إجمالي الغياب", "إجمالي الإجازات", "أيام مطبّق");

  const escapeCsv = (val: string | number) =>
    `"${String(val ?? "").replace(/"/g, '""')}"`;

  const rows = INSPECTOR_DIRECTORY.map((insp) => {
    const sum = computeInspectorSummary(insp, grid);
    const cols: Array<string | number> = [insp.name, insp.title];
    WEEK_DAYS.forEach((day) => {
      SHIFTS.forEach((shift) => {
        cols.push(grid[cellKey(insp.username, day, shift)] || "—");
      });
    });
    cols.push(sum.presentShifts, sum.absentShifts, sum.leaveShifts, sum.doubleDays);
    return cols.map(escapeCsv).join(",");
  });

  const bom = "\uFEFF";
  const blob = new Blob([bom + [headers.map(escapeCsv).join(","), ...rows].join("\n")], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `tamam-inspectors-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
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
}

function exportRowsToCsv(rows: FlattenedRow[]) {
  const headers = [
    "التاريخ",
    "الوردية",
    "الصالة",
    "الطراز",
    "الخط",
    "الماكينة",
    "نوع التوالف",
    "العيوب",
    "بيان التوالف",
    "عدد التوالف",
    "الإنتاج السليم",
    "الهولد",
    "الكمية",
    "عيب حرج",
    "المسجل بواسطة",
  ];

  const escapeCsv = (val: string | number | boolean) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };

  const lines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) =>
      [
        r.date,
        r.shift,
        r.hall,
        r.model,
        r.line,
        r.machine,
        r.scrapTypeLabel,
        r.defect,
        r.scrap,
        r.scrapCount,
        r.goodOutput,
        r.hold,
        r.quantity,
        r.critical ? "نعم" : "لا",
        r.createdBy,
      ]
        .map(escapeCsv)
        .join(",")
    ),
  ];

  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `chloride-qms-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function WeeklyAttendanceTable({
  role,
  grid,
  onChangeGrid,
}: {
  role: RoleType;
  grid: WeeklyAttendanceGrid;
  onChangeGrid: (next: WeeklyAttendanceGrid) => void;
}) {
  if (role !== "manager" && role !== "supervisor") {
    return null;
  }

  const canEdit = role === "supervisor";
  const [doubleShiftInspector, setDoubleShiftInspector] = useState(
    INSPECTOR_DIRECTORY[0]?.username || ""
  );
  const [doubleShiftDay, setDoubleShiftDay] = useState<WeekDayName>("السبت");
  const [doubleShiftPair, setDoubleShiftPair] = useState<"1-2" | "2-3">("1-2");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedInspector, setSelectedInspector] = useState<TeamProfile | null>(
    null
  );

  function setCell(
    username: string,
    day: WeekDayName,
    shift: ShiftName,
    value: CellStatus
  ) {
    if (!canEdit) return;
    const next: WeeklyAttendanceGrid = {
      ...grid,
      [cellKey(username, day, shift)]: value,
    };
    onChangeGrid(next);
    saveJson(WEEKLY_ATTENDANCE_KEY, next);
  }

  function applyDoubleShift() {
    if (!canEdit || !doubleShiftInspector) return;
    const s1: ShiftName =
      doubleShiftPair === "1-2" ? "الوردية الأولى" : "الوردية الثانية";
    const s2: ShiftName =
      doubleShiftPair === "1-2" ? "الوردية الثانية" : "الوردية الثالثة";
    const next: WeeklyAttendanceGrid = {
      ...grid,
      [cellKey(doubleShiftInspector, doubleShiftDay, s1)]: "حاضر",
      [cellKey(doubleShiftInspector, doubleShiftDay, s2)]: "حاضر",
    };
    onChangeGrid(next);
    saveJson(WEEKLY_ATTENDANCE_KEY, next);
  }

  function getStatusStyle(status: CellStatus): CSSProperties {
    if (status === "حاضر") {
      return { background: "#dcfce7", color: "#166534", fontWeight: 800 };
    }
    if (status === "غياب") {
      return { background: "#fee2e2", color: "#991b1b", fontWeight: 800 };
    }
    if (status === "إجازة") {
      return { background: "#dbeafe", color: "#1e40af", fontWeight: 800 };
    }
    return { background: "#ffffff", color: "#64748b" };
  }

  return (
    <section style={cardStyle}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 14,
          paddingBottom: 12,
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CalendarCheck size={20} />
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
            جدول الحضور والغياب والإجازات الأسبوعي للمفتشين (وردية أولى / تانية / تالتة)
          </h2>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => {
              setSelectedInspector(null);
              setZoomOpen(true);
            }}
          >
            <Maximize2 size={14} />
            <span>تكبير وعرض كل التفاصيل</span>
          </button>

          <button
            type="button"
            style={primaryBtnStyle}
            onClick={() => exportAttendanceSheet(grid)}
          >
            <Download size={14} />
            <span>تحميل شيت إكسل</span>
          </button>

          <span
            style={{
              padding: "5px 12px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
              background: canEdit ? "#ecfdf5" : "#f1f5f9",
              color: canEdit ? "#065f46" : "#334155",
              border: `1px solid ${canEdit ? "#a7f3d0" : "#cbd5e1"}`,
            }}
          >
            {canEdit
              ? "صلاحية المشرف: تعديل مباشر للخانات وتسجيل المطبّقين"
              : "عرض المدير فقط: متابعة الجدول الأسبوعي (بدون تعديل)"}
          </span>
        </div>
      </div>

      {canEdit ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            gap: 10,
            padding: 12,
            marginBottom: 14,
            borderRadius: 12,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        >
          <label style={{ ...fieldBoxStyle, flex: "1 1 200px" }}>
            <span>تسجيل سريع لمفتش مطبّق (حاضر ورديتين جنب بعض)</span>
            <select
              value={doubleShiftInspector}
              onChange={(e) => setDoubleShiftInspector(e.target.value)}
              style={inputControlStyle}
            >
              {INSPECTOR_DIRECTORY.map((insp) => (
                <option key={insp.username} value={insp.username}>
                  {insp.name}
                </option>
              ))}
            </select>
          </label>

          <label style={{ ...fieldBoxStyle, flex: "0 1 140px" }}>
            <span>اليوم</span>
            <select
              value={doubleShiftDay}
              onChange={(e) => setDoubleShiftDay(e.target.value as WeekDayName)}
              style={inputControlStyle}
            >
              {WEEK_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label style={{ ...fieldBoxStyle, flex: "0 1 180px" }}>
            <span>الورديتان المتتاليتان</span>
            <select
              value={doubleShiftPair}
              onChange={(e) =>
                setDoubleShiftPair(e.target.value as "1-2" | "2-3")
              }
              style={inputControlStyle}
            >
              <option value="1-2">وردية أولى + تانية</option>
              <option value="2-3">وردية تانية + تالتة</option>
            </select>
          </label>

          <button type="button" style={primaryBtnStyle} onClick={applyDoubleShift}>
            تطبيق "حاضر" في الورديتين
          </button>
        </div>
      ) : null}

      <div
        onClick={() => {
          setSelectedInspector(null);
          setZoomOpen(true);
        }}
        style={{
          marginBottom: 10,
          padding: "8px 12px",
          borderRadius: 10,
          background: "#f8fafc",
          border: "1px dashed #94a3b8",
          fontSize: 12,
          fontWeight: 700,
          color: "#334155",
          cursor: "pointer",
        }}
      >
        اضغط هنا أو على اسم أي مفتش لفتح نافذة مكبرة تعرض كل تفاصيل الجدول بوضوح.
      </div>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 11,
            minWidth: 1180,
          }}
        >
          <thead>
            <tr style={{ background: "#0f172a", color: "#ffffff" }}>
              <th
                rowSpan={2}
                style={{
                  border: "1px solid #334155",
                  padding: "8px 10px",
                  textAlign: "right",
                  minWidth: 170,
                  position: "sticky",
                  right: 0,
                  background: "#0f172a",
                  zIndex: 2,
                }}
              >
                اسم المفتش
              </th>
              {WEEK_DAYS.map((day) => (
                <th
                  key={day}
                  colSpan={3}
                  style={{
                    border: "1px solid #334155",
                    padding: "6px 4px",
                    textAlign: "center",
                  }}
                >
                  {day}
                </th>
              ))}
              <th
                rowSpan={2}
                style={{
                  border: "1px solid #334155",
                  padding: "6px 8px",
                  textAlign: "center",
                  minWidth: 120,
                }}
              >
                ملخص الأسبوع
              </th>
            </tr>
            <tr style={{ background: "#1e293b", color: "#f8fafc" }}>
              {WEEK_DAYS.map((day) =>
                SHIFTS.map((shift) => (
                  <th
                    key={`${day}-${shift}`}
                    style={{
                      border: "1px solid #334155",
                      padding: "4px 2px",
                      textAlign: "center",
                      minWidth: 48,
                    }}
                    title={`${day} — ${shift}`}
                  >
                    {SHORT_SHIFT_LABELS[shift]}
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody>
            {INSPECTOR_DIRECTORY.map((insp) => {
              const sum = computeInspectorSummary(insp, grid);
              return (
                <tr key={insp.username}>
                  <td
                    onClick={() => {
                      setSelectedInspector(insp);
                      setZoomOpen(true);
                    }}
                    title="اضغط لعرض كل تفاصيل هذا المفتش"
                    style={{
                      border: "1px solid #cbd5e1",
                      padding: "6px 8px",
                      fontWeight: 800,
                      background: "#f8fafc",
                      position: "sticky",
                      right: 0,
                      zIndex: 1,
                      cursor: "pointer",
                    }}
                  >
                    <div>{insp.name}</div>
                  </td>
                  {WEEK_DAYS.map((day) =>
                    SHIFTS.map((shift) => {
                      const val = grid[cellKey(insp.username, day, shift)] || "";
                      const st = getStatusStyle(val);
                      return (
                        <td
                          key={`${insp.username}-${day}-${shift}`}
                          style={{
                            border: "1px solid #cbd5e1",
                            padding: 2,
                            textAlign: "center",
                            ...st,
                          }}
                        >
                          {canEdit ? (
                            <select
                              aria-label={`${insp.name} - ${day} - ${shift}`}
                              value={val}
                              onChange={(e) =>
                                setCell(
                                  insp.username,
                                  day,
                                  shift,
                                  e.target.value as CellStatus
                                )
                              }
                              style={{
                                width: "100%",
                                border: "none",
                                background: "transparent",
                                fontSize: 10,
                                fontWeight: 700,
                                color: "inherit",
                                textAlign: "center",
                                cursor: "pointer",
                                padding: "4px 0",
                              }}
                            >
                              {CELL_STATUS_OPTIONS.map((opt) => (
                                <option key={opt || "empty"} value={opt}>
                                  {opt || "—"}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span>{val || "—"}</span>
                          )}
                        </td>
                      );
                    })
                  )}
                  <td
                    style={{
                      border: "1px solid #cbd5e1",
                      padding: "4px 6px",
                      fontSize: 10,
                      lineHeight: 1.5,
                      background: "#f8fafc",
                      textAlign: "center",
                    }}
                  >
                    <div>
                      ح: <strong>{sum.presentShifts}</strong> | غ:{" "}
                      <strong>{sum.absentShifts}</strong> | إج:{" "}
                      <strong>{sum.leaveShifts}</strong>
                    </div>
                    {sum.doubleDays > 0 ? (
                      <div style={{ color: "#0f766e", fontWeight: 800 }}>
                        مطبّق: {sum.doubleDays} يوم
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {zoomOpen ? (
        <div
          onClick={() => setZoomOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: 18,
              padding: 20,
              maxWidth: 1120,
              width: "100%",
              maxHeight: "88vh",
              overflowY: "auto",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                  {selectedInspector
                    ? `تفاصيل تمام المفتش: ${selectedInspector.name}`
                    : "العرض التفصيلي الكامل لتمام المفتشين"}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>
                  جميع الأيام والورديات والملخص الأسبوعي بوضوح كامل
                </p>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                {selectedInspector ? (
                  <button
                    type="button"
                    style={secondaryBtnStyle}
                    onClick={() => setSelectedInspector(null)}
                  >
                    عرض كل المفتشين
                  </button>
                ) : null}
                <button
                  type="button"
                  style={primaryBtnStyle}
                  onClick={() => exportAttendanceSheet(grid)}
                >
                  <Download size={14} />
                  <span>تحميل شيت إكسل</span>
                </button>
                <button
                  type="button"
                  style={secondaryBtnStyle}
                  onClick={() => setZoomOpen(false)}
                >
                  <X size={15} />
                  <span>إغلاق</span>
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(selectedInspector ? [selectedInspector] : INSPECTOR_DIRECTORY).map(
                (insp) => {
                  const sum = computeInspectorSummary(insp, grid);
                  return (
                    <div
                      key={insp.username}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: 14,
                        padding: 14,
                        background: "#f8fafc",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 10,
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: 15 }}>{insp.name}</strong>
                          <span
                            style={{
                              fontSize: 12,
                              color: "#64748b",
                              marginRight: 8,
                            }}
                          >
                            ({insp.title})
                          </span>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 800 }}>
                          حضور:{" "}
                          <span style={{ color: "#166534" }}>
                            {sum.presentShifts}
                          </span>{" "}
                          | غياب:{" "}
                          <span style={{ color: "#991b1b" }}>
                            {sum.absentShifts}
                          </span>{" "}
                          | إجازة:{" "}
                          <span style={{ color: "#1e40af" }}>
                            {sum.leaveShifts}
                          </span>
                          {sum.doubleDays > 0 ? (
                            <span style={{ color: "#0f766e", marginRight: 8 }}>
                              | مطبّق: {sum.doubleDays} يوم
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(150px, 1fr))",
                          gap: 8,
                        }}
                      >
                        {WEEK_DAYS.map((day) => (
                          <div
                            key={day}
                            style={{
                              background: "#ffffff",
                              border: "1px solid #e2e8f0",
                              borderRadius: 10,
                              padding: 8,
                              fontSize: 12,
                            }}
                          >
                            <div style={{ fontWeight: 800, marginBottom: 6 }}>
                              {day}
                            </div>
                            {SHIFTS.map((shift) => {
                              const val =
                                grid[cellKey(insp.username, day, shift)] || "—";
                              const st = getStatusStyle(
                                val === "—" ? "" : (val as CellStatus)
                              );
                              return (
                                <div
                                  key={shift}
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    padding: "3px 6px",
                                    borderRadius: 6,
                                    marginBottom: 3,
                                    ...st,
                                  }}
                                >
                                  <span>{SHORT_SHIFT_LABELS[shift]}</span>
                                  <span>{val}</span>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function QualityTeamDirectoryCard({ role }: { role: RoleType }) {
  if (role !== "manager" && role !== "supervisor") {
    return null;
  }

  return (
    <section style={cardStyle}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 14,
          paddingBottom: 10,
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Users size={19} />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
            فريق الجودة وأسماء الدخول والبريد الإلكتروني
          </h2>
        </div>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
          إجمالي الأعضاء: {ALL_PROFILES.length}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 12 }}>
        <div
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 12,
            background: "#f8fafc",
          }}
        >
          <strong>مدير الجودة:</strong>{" "}
          {QUALITY_MANAGERS.map((m) => (
            <span key={m.username}>
              {m.name} —{" "}
              <span dir="ltr" style={{ color: "#0284c7", fontWeight: 700 }}>
                {m.username}
              </span>{" "}
              ({" "}
              <span dir="ltr" style={{ color: "#0f766e", fontWeight: 700 }}>
                {m.email}
              </span>
              )
            </span>
          ))}
        </div>

        <div
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 12,
            background: "#f8fafc",
          }}
        >
          <strong>المشرف العام والمشرفون:</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
            {QUALITY_SUPERVISORS.map((s) => (
              <span
                key={s.username}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: "6px 10px",
                }}
              >
                <strong>{s.name}</strong> —{" "}
                <span dir="ltr" style={{ color: "#0284c7", fontWeight: 700 }}>
                  {s.username}
                </span>{" "}
                |{" "}
                <span dir="ltr" style={{ color: "#0f766e", fontWeight: 700 }}>
                  {s.email}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 12,
            background: "#f8fafc",
          }}
        >
          <strong>مفتشو الجودة ({INSPECTOR_DIRECTORY.length}):</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {INSPECTOR_DIRECTORY.map((insp) => (
              <div
                key={insp.username}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: "6px 10px",
                  flex: "1 1 250px",
                  minWidth: 0,
                  boxSizing: "border-box",
                }}
              >
                <strong>{insp.name}</strong>
                <div dir="ltr" style={{ color: "#0284c7", fontWeight: 700 }}>
                  {insp.username}
                </div>
                <div dir="ltr" style={{ color: "#0f766e", fontSize: 11 }}>
                  {insp.email}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function AnalyticsAndHallsDashboard({
  reports,
  role,
}: {
  reports: SavedReport[];
  role: RoleType;
}) {
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<string>("الكل");
  const [selectedHallFilter, setSelectedHallFilter] = useState<string>("الكل");

  const flatRows: FlattenedRow[] = reports.flatMap((r) =>
    (Array.isArray(r.items) ? r.items : []).map((it) => {
      const hall = it.hall || r.area || "صالة التجميع";
      return {
        ...it,
        hall,
        date: r.date || "—",
        shift: r.shift || "—",
        createdBy: r.createdBy || "مستخدم",
        scrapTypeLabel: getScrapTypeLabel(it),
        numericScrap: getRowScrapNumber(it),
        numericGood: parseNum(it.goodOutput),
        numericQty: parseNum(it.quantity),
      };
    })
  );

  const filteredRows = flatRows.filter((row) => {
    const matchShift =
      selectedShiftFilter === "الكل" || row.shift === selectedShiftFilter;
    const matchHall =
      selectedHallFilter === "الكل" || row.hall === selectedHallFilter;
    return matchShift && matchHall;
  });

  const scrapTypeMap = new Map<
    string,
    { label: string; totalScrap: number; occurrences: number; halls: Set<string> }
  >();
  for (const row of filteredRows) {
    if (row.numericScrap <= 0 && !row.defect && !row.scrap) continue;
    const label = row.scrapTypeLabel;
    const cur = scrapTypeMap.get(label) || {
      label,
      totalScrap: 0,
      occurrences: 0,
      halls: new Set<string>(),
    };
    cur.totalScrap += row.numericScrap;
    cur.occurrences += 1;
    cur.halls.add(row.hall);
    scrapTypeMap.set(label, cur);
  }
  const scrapTypesBreakdown = Array.from(scrapTypeMap.values()).sort(
    (a, b) => b.totalScrap - a.totalScrap || b.occurrences - a.occurrences
  );

  const dayMap = new Map<
    string,
    {
      date: string;
      totalScrap: number;
      totalGood: number;
      totalQty: number;
      itemsCount: number;
      shifts: Set<string>;
      halls: Set<string>;
    }
  >();

  for (const row of filteredRows) {
    const existing = dayMap.get(row.date) || {
      date: row.date,
      totalScrap: 0,
      totalGood: 0,
      totalQty: 0,
      itemsCount: 0,
      shifts: new Set<string>(),
      halls: new Set<string>(),
    };
    existing.totalScrap += row.numericScrap;
    existing.totalGood += row.numericGood;
    existing.totalQty += row.numericQty;
    existing.itemsCount += 1;
    existing.shifts.add(row.shift);
    existing.halls.add(row.hall);
    dayMap.set(row.date, existing);
  }

  const dailySeries = Array.from(dayMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day, idx, arr) => {
      const prev = idx > 0 ? arr[idx - 1] : null;
      const diffFromPrev = prev ? day.totalScrap - prev.totalScrap : 0;
      const isIncreased = prev ? day.totalScrap > prev.totalScrap : false;
      return {
        ...day,
        prevScrap: prev ? prev.totalScrap : null,
        diffFromPrev,
        isIncreased,
        scrapRate: formatScrapRate(day.totalScrap, day.totalGood + day.totalQty),
      };
    });

  const totalScrapAll = filteredRows.reduce((s, r) => s + r.numericScrap, 0);
  const totalGoodAll = filteredRows.reduce((s, r) => s + r.numericGood, 0);
  const totalQtyAll = filteredRows.reduce((s, r) => s + r.numericQty, 0);
  const overallScrapRate = formatScrapRate(
    totalScrapAll,
    totalGoodAll + totalQtyAll
  );
  const totalCriticalAll = filteredRows.filter((r) => r.critical).length;

  const latestDay =
    dailySeries.length > 0 ? dailySeries[dailySeries.length - 1] : null;
  const maxScrapInSeries = Math.max(
    1,
    ...dailySeries.map((d) => d.totalScrap)
  );

  return (
    <section style={cardStyle}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 14,
          paddingBottom: 12,
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <BarChart3 size={20} />
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
            داشبورد تحليل التوالف وأنواعها ({role === "manager" ? "للمدير" : "للمشرفين"})
          </h2>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <select
            value={selectedShiftFilter}
            onChange={(e) => setSelectedShiftFilter(e.target.value)}
            style={{
              ...inputControlStyle,
              width: "auto",
              padding: "7px 10px",
              fontSize: 12,
            }}
          >
            <option value="الكل">كل الورديات</option>
            {SHIFTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={selectedHallFilter}
            onChange={(e) => setSelectedHallFilter(e.target.value)}
            style={{
              ...inputControlStyle,
              width: "auto",
              padding: "7px 10px",
              fontSize: 12,
            }}
          >
            <option value="الكل">كل الصالات</option>
            {HALLS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>

          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => exportRowsToCsv(filteredRows)}
          >
            <Download size={14} />
            <span>تصدير CSV / Excel</span>
          </button>
        </div>
      </div>

      {latestDay && latestDay.isIncreased ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 14px",
            borderRadius: 12,
            marginBottom: 14,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          <AlertTriangle size={18} />
          <span>
            تنبيه زيادة توالف: يوم ({latestDay.date}) سجل ({latestDay.totalScrap})
            بزيادة (+{latestDay.diffFromPrev}) عن اليوم السابق ({latestDay.prevScrap}).
          </span>
        </div>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي التوالف
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#dc2626", marginTop: 4 }}>
            {totalScrapAll}
          </div>
        </div>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            نسبة التوالف العامة
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            {overallScrapRate}
          </div>
        </div>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            الإنتاج السليم
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#059669", marginTop: 4 }}>
            {totalGoodAll}
          </div>
        </div>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            العيوب الحرجة
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {totalCriticalAll}
          </div>
        </div>
      </div>

      <div
        style={{
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 14,
          marginBottom: 16,
          background: "#f8fafc",
        }}
      >
        <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800 }}>
          تفصيل أنواع التوالف نفسها ({scrapTypesBreakdown.length} نوع)
        </h3>
        {scrapTypesBreakdown.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
            لا توجد أنواع توالف مسجلة بعد.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {scrapTypesBreakdown.map((item) => {
              const share =
                totalScrapAll > 0
                  ? `${((item.totalScrap / totalScrapAll) * 100).toFixed(1)}%`
                  : "—";
              return (
                <div
                  key={item.label}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: "8px 12px",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <strong>{item.label}</strong>
                    <span style={{ color: "#64748b", marginRight: 8 }}>
                      ({Array.from(item.halls).join("، ")})
                    </span>
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    الكمية/العدد:{" "}
                    <span style={{ color: "#dc2626" }}>{item.totalScrap}</span> |
                    التكرار: <span>{item.occurrences}</span> | النسبة:{" "}
                    <span style={{ color: "#0284c7" }}>{share}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div
        style={{
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 14,
          background: "#f8fafc",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <TrendingUp size={17} />
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>
            تطور التوالف يوم بيوم ({dailySeries.length} يوم)
          </h3>
        </div>
        {dailySeries.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
            لا توجد تقارير مسجلة بعد.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {dailySeries.map((day) => {
              const barWidth = Math.max(
                4,
                Math.min(100, Math.round((day.totalScrap / maxScrapInSeries) * 100))
              );
              return (
                <div
                  key={day.date}
                  style={{
                    background: "#ffffff",
                    border: day.isIncreased
                      ? "1px solid #fca5a5"
                      : "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      marginBottom: 6,
                    }}
                  >
                    <strong>{day.date}</strong>
                    <span>
                      توالف: <strong style={{ color: "#dc2626" }}>{day.totalScrap}</strong>{" "}
                      | نسبة: <strong>{day.scrapRate}</strong>
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      width: "100%",
                      borderRadius: 999,
                      background: "#f1f5f9",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${barWidth}%`,
                        borderRadius: 999,
                        background: day.isIncreased ? "#ef4444" : "#0ea5e9",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function HallFields({
  item,
  hall,
  models,
  defects,
  onChange,
}: {
  item: InspectionItem;
  hall: HallName;
  models: string[];
  defects: string[];
  onChange: <K extends keyof InspectionItem>(
    field: K,
    value: InspectionItem[K]
  ) => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 14 }}>
      <label style={fieldBoxStyle}>
        <span>الطراز</span>
        <select
          value={item.model}
          onChange={(e) => onChange("model", e.target.value)}
          style={inputControlStyle}
        >
          <option value="">
            {models.length === 0 ? "لا توجد طرازات مضافة بعد" : "اختر الطراز"}
          </option>
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>

      {hall === "صالة التجميع" ? (
        <>
          <label style={fieldBoxStyle}>
            <span>الخط</span>
            <input
              value={item.line}
              onChange={(e) => onChange("line", e.target.value)}
              placeholder="مثال: خط 1 أو خط 2"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>الإنتاج السليم</span>
            <input
              type="number"
              min={0}
              value={item.goodOutput}
              onChange={(e) => onChange("goodOutput", e.target.value)}
              placeholder="عدد الوحدات السليمة"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>عدد التوالف</span>
            <input
              type="number"
              min={0}
              value={item.scrapCount}
              onChange={(e) => onChange("scrapCount", e.target.value)}
              placeholder="عدد التوالف"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>نوع / بيان التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="اكتب نوع التوالف نفسها"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>العيوب</span>
            <select
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              style={inputControlStyle}
            >
              <option value="">اختر العيب</option>
              {defects.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : null}

      {hall === "صالة الشحن" ? (
        <>
          <label style={fieldBoxStyle}>
            <span>نوع / بيان التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="اكتب نوع التوالف نفسها"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>عدد التوالف</span>
            <input
              type="number"
              min={0}
              value={item.scrapCount}
              onChange={(e) => onChange("scrapCount", e.target.value)}
              placeholder="عدد التوالف"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>العيوب</span>
            <select
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              style={inputControlStyle}
            >
              <option value="">اختر العيب</option>
              {defects.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : null}

      {hall === "صالة التصنيع" ? (
        <>
          <label style={fieldBoxStyle}>
            <span>الماكينة</span>
            <input
              value={item.machine}
              onChange={(e) => onChange("machine", e.target.value)}
              placeholder="اسم أو رقم الماكينة"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>العيوب</span>
            <select
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              style={inputControlStyle}
            >
              <option value="">اختر العيب</option>
              {defects.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label style={fieldBoxStyle}>
            <span>نوع / بيان التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="اكتب نوع التوالف نفسها"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>الهولد</span>
            <input
              value={item.hold}
              onChange={(e) => onChange("hold", e.target.value)}
              placeholder="حالة / كمية الهولد"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>الكمية</span>
            <input
              type="number"
              min={0}
              value={item.quantity}
              onChange={(e) => onChange("quantity", e.target.value)}
              placeholder="الكمية"
              style={inputControlStyle}
            />
          </label>
        </>
      ) : null}

      {hall === "قسم التغليف" ? (
        <>
          <label style={fieldBoxStyle}>
            <span>العيوب</span>
            <select
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              style={inputControlStyle}
            >
              <option value="">اختر العيب</option>
              {defects.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label style={fieldBoxStyle}>
            <span>نوع / بيان التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="اكتب نوع التوالف نفسها"
              style={inputControlStyle}
            />
          </label>
          <label style={fieldBoxStyle}>
            <span>الكمية</span>
            <input
              type="number"
              min={0}
              value={item.quantity}
              onChange={(e) => onChange("quantity", e.target.value)}
              placeholder="الكمية"
              style={inputControlStyle}
            />
          </label>
        </>
      ) : null}

      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid #cbd5e1",
          background: "#ffffff",
          fontSize: 13,
          fontWeight: 700,
          alignSelf: "flex-end",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={item.critical}
          onChange={(e) => onChange("critical", e.target.checked)}
        />
        <span>عيب حرج</span>
      </label>
    </div>
  );
}

function ReportsNewPage() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [currentUser, setCurrentUser] = useState<ActiveUser>(() =>
    resolveSessionUser()
  );
  const [models, setModels] = useState<string[]>(DEFAULT_MODELS);
  const [defects, setDefects] = useState<string[]>(DEFAULT_DEFECTS);
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [weeklyGrid, setWeeklyGrid] = useState<WeeklyAttendanceGrid>({});

  const [newModelInput, setNewModelInput] = useState("");
  const [editingModelIndex, setEditingModelIndex] = useState<number | null>(null);
  const [editingModelValue, setEditingModelValue] = useState("");

  const [newDefectInput, setNewDefectInput] = useState("");
  const [editingDefectIndex, setEditingDefectIndex] = useState<number | null>(null);
  const [editingDefectValue, setEditingDefectValue] = useState("");

  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState(todayStr);
  const [shift, setShift] = useState<ShiftName>("الوردية الأولى");
  const [area, setArea] = useState<HallName>("صالة التجميع");
  const [items, setItems] = useState<InspectionItem[]>(() => [
    createEmptyItem("صالة التجميع"),
  ]);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setCurrentUser(resolveSessionUser());
    setModels(loadJson<string[]>(MODELS_KEY, DEFAULT_MODELS));
    setDefects(loadJson<string[]>(DEFECTS_KEY, DEFAULT_DEFECTS));
    setSavedReports(loadJson<SavedReport[]>(REPORTS_KEY, []));
    setWeeklyGrid(loadJson<WeeklyAttendanceGrid>(WEEKLY_ATTENDANCE_KEY, {}));
  }, []);

  const isManager = currentUser.role === "manager";
  const isSupervisor = currentUser.role === "supervisor";
  const isInspector = currentUser.role === "inspector";

  function updateModels(next: string[]) {
    if (!isSupervisor) return;
    setModels(next);
    saveJson(MODELS_KEY, next);
  }

  function updateDefects(next: string[]) {
    if (!isSupervisor) return;
    setDefects(next);
    saveJson(DEFECTS_KEY, next);
  }

  function handleAddModel(e: FormEvent) {
    e.preventDefault();
    if (!isSupervisor) return;
    const clean = newModelInput.trim();
    if (!clean) return;
    if (models.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: "error", text: "هذا الطراز مضاف بالفعل." });
      return;
    }
    updateModels([...models, clean]);
    setNewModelInput("");
    setFeedback({ type: "success", text: `تم إضافة الطراز "${clean}".` });
  }

  function handleSaveModelEdit(index: number) {
    if (!isSupervisor) return;
    const clean = editingModelValue.trim();
    if (!clean) return;
    const oldModel = models[index];
    updateModels(models.map((m, i) => (i === index ? clean : m)));
    setItems((prev) =>
      prev.map((it) => (it.model === oldModel ? { ...it, model: clean } : it))
    );
    setEditingModelIndex(null);
    setEditingModelValue("");
  }

  function handleDeleteModel(index: number) {
    if (!isSupervisor) return;
    updateModels(models.filter((_, i) => i !== index));
    if (editingModelIndex === index) setEditingModelIndex(null);
  }

  function handleAddDefect(e: FormEvent) {
    e.preventDefault();
    if (!isSupervisor) return;
    const clean = newDefectInput.trim();
    if (!clean) return;
    if (defects.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: "error", text: "هذا العيب مضاف بالفعل." });
      return;
    }
    updateDefects([...defects, clean]);
    setNewDefectInput("");
    setFeedback({ type: "success", text: `تم إضافة العيب "${clean}".` });
  }

  function handleSaveDefectEdit(index: number) {
    if (!isSupervisor) return;
    const clean = editingDefectValue.trim();
    if (!clean) return;
    const oldDefect = defects[index];
    updateDefects(defects.map((d, i) => (i === index ? clean : d)));
    setItems((prev) =>
      prev.map((it) => (it.defect === oldDefect ? { ...it, defect: clean } : it))
    );
    setEditingDefectIndex(null);
    setEditingDefectValue("");
  }

  function handleDeleteDefect(index: number) {
    if (!isSupervisor) return;
    updateDefects(defects.filter((_, i) => i !== index));
    if (editingDefectIndex === index) setEditingDefectIndex(null);
  }

  function canEditReport(report: SavedReport): boolean {
    if (isSupervisor) return true;
    if (isInspector) {
      return report.createdByUsername === currentUser.username;
    }
    return false;
  }

  function startEditingReport(report: SavedReport) {
    if (!canEditReport(report)) return;
    setEditingReportId(report.id);
    setReportDate(report.date);
    setShift(report.shift);
    setArea(report.area);
    setItems(report.items.map((it) => ({ ...it })));
    setFeedback({
      type: "success",
      text: `جاري تعديل التقرير (${report.area} — ${report.shift} — ${report.date}).`,
    });
  }

  function deleteReport(reportId: string) {
    if (!isSupervisor) return;
    const next = savedReports.filter((r) => r.id !== reportId);
    setSavedReports(next);
    saveJson(REPORTS_KEY, next);
    if (editingReportId === reportId) {
      setEditingReportId(null);
    }
  }

  function persistReport(status: "draft" | "submitted") {
    if (isManager) return;
    const normalizedItems = items.map((it) => ({ ...it, hall: area }));
    const nowIso = new Date().toISOString();

    if (editingReportId) {
      const target = savedReports.find((r) => r.id === editingReportId);
      if (!target || !canEditReport(target)) {
        setFeedback({ type: "error", text: "لا تملك صلاحية تعديل هذا التقرير." });
        return;
      }
      const next = savedReports.map((r) =>
        r.id === editingReportId
          ? {
              ...r,
              status,
              date: reportDate,
              shift,
              area,
              items: normalizedItems,
              updatedAt: nowIso,
            }
          : r
      );
      setSavedReports(next);
      saveJson(REPORTS_KEY, next);
      setEditingReportId(null);
      setItems([createEmptyItem(area, models[0] || "", defects[0] || "")]);
      setFeedback({ type: "success", text: "تم حفظ تعديلات التقرير بنجاح." });
      return;
    }

    const newReport: SavedReport = {
      id: `RPT-${Date.now()}`,
      status,
      date: reportDate,
      shift,
      area,
      createdBy: currentUser.name,
      createdByUsername: currentUser.username,
      createdByRole: currentUser.role,
      items: normalizedItems,
      savedAt: nowIso,
    };

    const next = [newReport, ...savedReports];
    setSavedReports(next);
    saveJson(REPORTS_KEY, next);
    setItems([createEmptyItem(area, models[0] || "", defects[0] || "")]);
    setFeedback({
      type: "success",
      text:
        status === "draft"
          ? `تم حفظ التقرير (${area} — ${shift} — ${reportDate}) كمسودة.`
          : `تم تقديم وحفظ التقرير (${area} — ${shift} — ${reportDate}).`,
    });
  }

  const visibleReports = isInspector
    ? savedReports.filter((r) => r.createdByUsername === currentUser.username)
    : savedReports;

  return (
    <div
      dir="rtl"
      style={{
        maxWidth: 1120,
        margin: "0 auto",
        padding: "16px 14px 40px",
        color: "#0f172a",
        boxSizing: "border-box",
      }}
    >
      <section
        style={{
          ...cardStyle,
          background: "#0f172a",
          color: "#ffffff",
          borderColor: "#0f172a",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 17, fontWeight: 800 }}>
            {buildWelcomeMessage(currentUser)}
          </div>
          <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 4 }}>
            {isManager
              ? "وضع المدير: عرض ومتابعة فقط بدون تعديل"
              : isSupervisor
              ? "وضع المشرف: صلاحية كاملة للإضافة والتعديل والحذف"
              : "وضع المفتش: تسجيل وتعديل تقارير الفحص والتوالف الخاصة بك فقط"}
          </div>
        </div>

        <Link
          to="/"
          style={{
            ...secondaryBtnStyle,
            background: "#1e293b",
            color: "#ffffff",
            borderColor: "#475569",
            textDecoration: "none",
          }}
        >
          <Home size={15} />
          <span>الواجهة الرئيسية</span>
        </Link>
      </section>

      {feedback ? (
        <div
          style={{
            marginBottom: 16,
            padding: "12px 14px",
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
            background: feedback.type === "success" ? "#ecfdf5" : "#fef2f2",
            color: feedback.type === "success" ? "#065f46" : "#991b1b",
            border: `1px solid ${feedback.type === "success" ? "#a7f3d0" : "#fecaca"}`,
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      {isManager || isSupervisor ? (
        <>
          <AnalyticsAndHallsDashboard
            reports={savedReports}
            role={currentUser.role}
          />
          <WeeklyAttendanceTable
            role={currentUser.role}
            grid={weeklyGrid}
            onChangeGrid={setWeeklyGrid}
          />
          <QualityTeamDirectoryCard role={currentUser.role} />
        </>
      ) : null}

      {isSupervisor ? (
        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            <Settings2 size={19} />
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              إدارة الطرازات وأنواع العيوب (المشرفون فقط)
            </h2>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            <div
              style={{
                flex: "1 1 320px",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 14,
                background: "#f8fafc",
              }}
            >
              <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800 }}>
                طرازات البطاريات ({models.length})
              </h3>
              <form
                onSubmit={handleAddModel}
                style={{ display: "flex", gap: 8, marginBottom: 10 }}
              >
                <input
                  type="text"
                  value={newModelInput}
                  onChange={(e) => setNewModelInput(e.target.value)}
                  placeholder="أضف طراز جديد..."
                  style={{ ...inputControlStyle, flex: 1 }}
                />
                <button type="submit" style={primaryBtnStyle}>
                  <Plus size={15} />
                  <span>إضافة</span>
                </button>
              </form>
              {models.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  لا توجد طرازات مضافة حالياً.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {models.map((m, idx) => (
                    <div
                      key={`${m}-${idx}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        background: "#ffffff",
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      {editingModelIndex === idx ? (
                        <>
                          <input
                            value={editingModelValue}
                            onChange={(e) => setEditingModelValue(e.target.value)}
                            style={{ ...inputControlStyle, padding: "5px 8px" }}
                          />
                          <button
                            type="button"
                            style={primaryBtnStyle}
                            onClick={() => handleSaveModelEdit(idx)}
                          >
                            حفظ
                          </button>
                        </>
                      ) : (
                        <>
                          <strong style={{ fontSize: 13 }}>{m}</strong>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              style={secondaryBtnStyle}
                              onClick={() => {
                                setEditingModelIndex(idx);
                                setEditingModelValue(m);
                              }}
                            >
                              تعديل
                            </button>
                            <button
                              type="button"
                              style={secondaryBtnStyle}
                              onClick={() => handleDeleteModel(idx)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              style={{
                flex: "1 1 320px",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 14,
                background: "#f8fafc",
              }}
            >
              <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800 }}>
                أنواع العيوب ({defects.length})
              </h3>
              <form
                onSubmit={handleAddDefect}
                style={{ display: "flex", gap: 8, marginBottom: 10 }}
              >
                <input
                  type="text"
                  value={newDefectInput}
                  onChange={(e) => setNewDefectInput(e.target.value)}
                  placeholder="أضف نوع عيب..."
                  style={{ ...inputControlStyle, flex: 1 }}
                />
                <button type="submit" style={primaryBtnStyle}>
                  <Plus size={15} />
                  <span>إضافة</span>
                </button>
              </form>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {defects.map((d, idx) => (
                  <div
                    key={`${d}-${idx}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      background: "#ffffff",
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {editingDefectIndex === idx ? (
                      <>
                        <input
                          value={editingDefectValue}
                          onChange={(e) => setEditingDefectValue(e.target.value)}
                          style={{ ...inputControlStyle, padding: "5px 8px" }}
                        />
                        <button
                          type="button"
                          style={primaryBtnStyle}
                          onClick={() => handleSaveDefectEdit(idx)}
                        >
                          حفظ
                        </button>
                      </>
                    ) : (
                      <>
                        <strong style={{ fontSize: 13 }}>{d}</strong>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            style={secondaryBtnStyle}
                            onClick={() => {
                              setEditingDefectIndex(idx);
                              setEditingDefectValue(d);
                            }}
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            style={secondaryBtnStyle}
                            onClick={() => handleDeleteDefect(idx)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {isSupervisor || isInspector ? (
        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ClipboardList size={19} />
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                {editingReportId ? "تعديل تقرير الفحص والتوالف" : "تسجيل تقرير فحص وتوالف"}
              </h2>
            </div>
            {editingReportId ? (
              <button
                type="button"
                style={secondaryBtnStyle}
                onClick={() => {
                  setEditingReportId(null);
                  setItems([createEmptyItem(area, models[0] || "", defects[0] || "")]);
                }}
              >
                إلغاء التعديل
              </button>
            ) : null}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 18 }}>
            <label style={fieldBoxStyle}>
              <span>التاريخ</span>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                style={inputControlStyle}
              />
            </label>

            <label style={fieldBoxStyle}>
              <span>الوردية</span>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as ShiftName)}
                style={inputControlStyle}
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldBoxStyle}>
              <span>الصالة / القسم</span>
              <select
                value={area}
                onChange={(e) => {
                  const nextHall = e.target.value as HallName;
                  setArea(nextHall);
                  setItems((prev) => prev.map((it) => ({ ...it, hall: nextHall })));
                }}
                style={inputControlStyle}
              >
                {HALLS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <strong style={{ fontSize: 14 }}>بنود الفحص والتوالف — {area}</strong>
            <button
              type="button"
              style={secondaryBtnStyle}
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  createEmptyItem(area, models[0] || "", defects[0] || ""),
                ])
              }
            >
              <Plus size={15} />
              <span>إضافة بند</span>
            </button>
          </div>

          {items.map((item, idx) => (
            <div
              key={item.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 14,
                marginBottom: 14,
                background: "#f8fafc",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <strong style={{ fontSize: 13 }}>بند #{idx + 1}</strong>
                {items.length > 1 ? (
                  <button
                    type="button"
                    style={secondaryBtnStyle}
                    onClick={() =>
                      setItems((prev) => prev.filter((x) => x.id !== item.id))
                    }
                  >
                    <Trash2 size={14} />
                    <span>حذف</span>
                  </button>
                ) : null}
              </div>

              <HallFields
                item={item}
                hall={area}
                models={models}
                defects={defects}
                onChange={(field, value) =>
                  setItems((prev) =>
                    prev.map((x) => (x.id === item.id ? { ...x, [field]: value } : x))
                  )
                }
              />

              <div style={{ marginBottom: 12 }}>
                <label style={{ ...fieldBoxStyle, flex: "none", width: "100%" }}>
                  <span>ملاحظات الفحص</span>
                  <textarea
                    rows={2}
                    value={item.notes}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, notes: e.target.value } : x
                        )
                      )
                    }
                    placeholder="وصف الملاحظة أو العيب..."
                    style={{ ...inputControlStyle, resize: "vertical" }}
                  />
                </label>
              </div>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: 12,
                  borderRadius: 10,
                  border: "1.5px dashed #94a3b8",
                  background: "#ffffff",
                  cursor: "pointer",
                  fontSize: 12,
                }}
              >
                <Camera size={18} />
                <span>
                  {item.photoNames.length > 0
                    ? `تم إرفاق: ${item.photoNames.join("، ")}`
                    : "إرفاق صور العيوب"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setItems((prev) =>
                      prev.map((x) =>
                        x.id === item.id
                          ? { ...x, photoNames: files.map((f) => f.name) }
                          : x
                      )
                    );
                  }}
                />
              </label>
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button
              type="button"
              style={secondaryBtnStyle}
              onClick={() => persistReport("draft")}
            >
              <Save size={16} />
              <span>{editingReportId ? "حفظ التعديل كمسودة" : "حفظ كمسودة"}</span>
            </button>
            <button
              type="button"
              style={primaryBtnStyle}
              onClick={() => persistReport("submitted")}
            >
              <Send size={16} />
              <span>{editingReportId ? "تحديث التقرير" : "تقديم التقرير"}</span>
            </button>
          </div>
        </section>
      ) : null}

      <section style={cardStyle}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 800 }}>
          {isInspector
            ? `تقارير الفحص والتوالف الخاصة بك (${visibleReports.length})`
            : `سجل تقارير الفحص والتوالف (${visibleReports.length})`}
        </h2>

        {visibleReports.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            لا توجد تقارير مسجلة حالياً.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {visibleReports.map((rep) => (
              <div
                key={rep.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 12,
                  background: "#f8fafc",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  fontSize: 13,
                }}
              >
                <div>
                  <strong>{rep.area}</strong> — {rep.shift} — {rep.date} (
                  {rep.items.length} بند)
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 3 }}>
                    بواسطة: <strong>{rep.createdBy}</strong> | الحالة:{" "}
                    {rep.status === "submitted" ? "مقدّم" : "مسودة"}
                    {rep.updatedAt ? " | تم التعديل" : ""}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  {canEditReport(rep) ? (
                    <button
                      type="button"
                      style={secondaryBtnStyle}
                      onClick={() => startEditingReport(rep)}
                    >
                      <Edit3 size={14} />
                      <span>تعديل</span>
                    </button>
                  ) : null}
                  {isSupervisor ? (
                    <button
                      type="button"
                      style={secondaryBtnStyle}
                      onClick={() => deleteReport(rep.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
