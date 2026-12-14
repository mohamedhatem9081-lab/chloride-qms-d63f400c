import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ClipboardList,
  Plus,
  Trash2,
  ArrowLeft,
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
  Check,
  X,
  Users,
} from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { pageMeta } from "@/lib/page-meta";

const SESSION_KEY = "chloride_qms_session_v5";
const MODELS_KEY = "chloride_qms_models_v1";
const DEFECTS_KEY = "chloride_qms_defects_v1";
const REPORTS_KEY = "chloride_qms_reports_v1";
const ATTENDANCE_KEY = "chloride_qms_attendance_v1";

const DEFAULT_MODELS = ["N80L CACB", "N80 LGACB", "N50 LGACB"];

const DEFAULT_DEFECTS = [
  "عيب شحن / ضعف جهد",
  "تسريب حمض أو شروخ في الصندوق",
  "عيب أقطاب / لحام داخلي",
  "عيب ليبل أو ترميز / مظهر خارجي",
  "بطارية مرتجعة تحتاج فحص تفصيلي",
];

const SHIFTS = ["الوردية الأولى", "الوردية الثانية", "الوردية الثالثة"] as const;

type AttendanceStatus = "حاضر" | "إجازة" | "غياب" | "مأمورية";
const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  "حاضر",
  "إجازة",
  "غياب",
  "مأمورية",
];

type RoleType = "manager" | "supervisor" | "inspector";

type ActiveSession = {
  email: string;
  name: string;
  role: RoleType;
};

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
  name: string;
  title: string;
  role: RoleType;
  email: string;
  sap?: string;
  department?: string;
};

const QUALITY_MANAGERS: QualityTeamMember[] = [
  {
    name: "محمد رمضان",
    title: "مدير الجودة",
    role: "manager",
    email: "mohamed.ramadan@chloride-qms.local",
  },
];

const QUALITY_SUPERVISORS: QualityTeamMember[] = [
  {
    name: "عبدالرحمن بسيوني",
    title: "مشرف عام الجودة",
    role: "supervisor",
    email: "abdelrahman.basyouni@chloride-qms.local",
  },
  {
    name: "محمد حاتم",
    title: "مشرف الجودة",
    role: "supervisor",
    email: "mohamed.hatem@chloride-qms.local",
  },
  {
    name: "أحمد عابدين",
    title: "مشرف الجودة",
    role: "supervisor",
    email: "ahmed.abdeen@chloride-qms.local",
  },
  {
    name: "إبراهيم سامي",
    title: "مشرف الجودة",
    role: "supervisor",
    email: "ibrahim.samy@chloride-qms.local",
  },
];

const INSPECTOR_DIRECTORY: QualityTeamMember[] = [
  { sap: "179", name: "رجب علي فاضل", title: "مفتش الجودة", department: "التصنيع", role: "inspector", email: "ragab.fadel.179@chloride-qms.local" },
  { sap: "1463", name: "أحمد سالم", title: "مفتش الجودة", department: "التصنيع", role: "inspector", email: "ahmed.salem.1463@chloride-qms.local" },
  { sap: "125", name: "سامي ندا", title: "مفتش الجودة", department: "التصنيع", role: "inspector", email: "samy.nada.125@chloride-qms.local" },
  { sap: "32", name: "ياسر سيد", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "yasser.sayed.32@chloride-qms.local" },
  { sap: "1318", name: "محمد سعيد الشنتوري", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "mohamed.shantoury.1318@chloride-qms.local" },
  { sap: "1289", name: "عبد العزيز ممدوح", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "abdelaziz.mamdouh.1289@chloride-qms.local" },
  { sap: "1277", name: "أحمد بلال عبد الجليل", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "ahmed.belal.1277@chloride-qms.local" },
  { sap: "103", name: "محمد طه", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "mohamed.taha.103@chloride-qms.local" },
  { sap: "210", name: "مصطفى إسماعيل", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "mostafa.ismail.210@chloride-qms.local" },
  { sap: "237", name: "أيمن فاروق", title: "مفتش الجودة", department: "تجميع", role: "inspector", email: "ayman.farouk.237@chloride-qms.local" },
  { sap: "105", name: "وجيه موسى", title: "مفتش الجودة", department: "الشحن", role: "inspector", email: "wagih.moussa.105@chloride-qms.local" },
  { sap: "1311", name: "محمود محمد العطفي", title: "مفتش الجودة", department: "الشحن", role: "inspector", email: "mahmoud.alatfy.1311@chloride-qms.local" },
  { sap: "117", name: "طارق أحمد", title: "مفتش الجودة", department: "الشحن", role: "inspector", email: "tarek.ahmed.117@chloride-qms.local" },
  { sap: "1319", name: "يوسف سيد", title: "مفتش الجودة", department: "الشحن", role: "inspector", email: "youssef.sayed.1319@chloride-qms.local" },
  { sap: "81", name: "سعيد عبد النبي", title: "مفتش الجودة", department: "الشحن", role: "inspector", email: "saeed.abdelnaby.81@chloride-qms.local" },
  { sap: "300", name: "هاني بدري", title: "مفتش الجودة", department: "الشحن", role: "inspector", email: "hany.badry.300@chloride-qms.local" },
  { sap: "1290", name: "محمود أحمد زهران", title: "مفتش الجودة", department: "التغليف والطباعة", role: "inspector", email: "mahmoud.zahran.1290@chloride-qms.local" },
  { sap: "148", name: "محمد الشافعي", title: "مفتش الجودة", department: "التغليف والطباعة", role: "inspector", email: "mohamed.elshafei.148@chloride-qms.local" },
  { sap: "272", name: "محمد علي", title: "مفتش الجودة", department: "التغليف والطباعة", role: "inspector", email: "mohamed.ali.272@chloride-qms.local" },
  { sap: "62", name: "ماجد شاهين", title: "مفتش الجودة", department: "التغليف والطباعة", role: "inspector", email: "maged.shaheen.62@chloride-qms.local" },
  { sap: "1226", name: "محمد فوزي", title: "مفتش الجودة", department: "خامات", role: "inspector", email: "mohamed.fawzy.1226@chloride-qms.local" },
  { sap: "98", name: "أيمن عبد الحفيظ", title: "مفتش الجودة", department: "مخزون الجاهز", role: "inspector", email: "ayman.abdelhafeez.98@chloride-qms.local" },
  { sap: "158", name: "محمد إسماعيل", title: "مفتش الجودة", department: "مخزون الجاهز", role: "inspector", email: "mohamed.ismail.158@chloride-qms.local" },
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
  shift: string;
  area: HallName;
  createdBy: string;
  createdByRole: RoleType;
  items: InspectionItem[];
  savedAt: string;
};

type AttendanceRecord = {
  id: string;
  inspectorName: string;
  inspectorEmail: string;
  hall: HallName;
  date: string;
  shift: string;
  status: AttendanceStatus;
  leaveType: string;
  overtimeHours: string;
  notes: string;
  updatedBy: string;
  updatedAt: string;
};

type FlattenedRow = InspectionItem & {
  date: string;
  shift: string;
  hall: HallName;
  createdBy: string;
  numericScrap: number;
  numericGood: number;
  numericQty: number;
};

export const Route = createFileRoute("/reports/new")({
  head: () => pageMeta("تقرير فحص جديد"),
  component: NewReport,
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
  padding: "9px 14px",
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

function formatScrapRate(scrap: number, baseVolume: number): string {
  if (scrap <= 0 || baseVolume <= 0) return "0.0%";
  const rate = (scrap / (scrap + baseVolume)) * 100;
  return `${rate.toFixed(1)}%`;
}

function findInspectorEmail(name: string): string {
  const found = ALL_QUALITY_MEMBERS.find(
    (item) => item.name.trim() === name.trim()
  );
  if (found) return found.email;
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^\w.]/g, "");
  return slug ? `${slug}@chloride-qms.local` : "inspector@chloride-qms.local";
}

function exportRowsToCsv(rows: FlattenedRow[]) {
  const headers = [
    "التاريخ",
    "الوردية",
    "الصالة",
    "الطراز",
    "الخط",
    "الماكينة",
    "العيوب",
    "التوالف",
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

function loadSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSession;
    if (
      parsed &&
      (parsed.role === "manager" ||
        parsed.role === "supervisor" ||
        parsed.role === "inspector")
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadStringList(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveStringList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function loadSavedReports(): SavedReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadAttendanceRecords(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(ATTENDANCE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((r: AttendanceRecord) => ({
      ...r,
      inspectorEmail: r.inspectorEmail || findInspectorEmail(r.inspectorName || ""),
    }));
  } catch {
    return [];
  }
}

function saveAttendanceRecords(records: AttendanceRecord[]) {
  try {
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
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
          <option value="">اختر الطراز</option>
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
            <span>التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="بيان أو وصف التوالف"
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
            <span>التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="بيان أو عدد التوالف"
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
            <span>التوالف</span>
            <input
              value={item.scrap}
              onChange={(e) => onChange("scrap", e.target.value)}
              placeholder="بيان أو عدد التوالف"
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

// ============================================================================
// دليل فريق الجودة (المدير، المشرف العام، المشرفون، المفتشون) للمشرف والمدير
// ============================================================================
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
            فريق الجودة وإيميلات الأعضاء
          </h2>
        </div>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
          إجمالي الأعضاء: {ALL_QUALITY_MEMBERS.length}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 12,
            background: "#f8fafc",
          }}
        >
          <strong style={{ fontSize: 13, color: "#0f172a" }}>مدير الجودة:</strong>
          <div style={{ marginTop: 6, fontSize: 12, color: "#334155" }}>
            {QUALITY_MANAGERS.map((m) => (
              <div key={m.email}>
                <strong>{m.name}</strong> ({m.title}) —{" "}
                <span style={{ color: "#0284c7", fontWeight: 700 }}>{m.email}</span>
              </div>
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
          <strong style={{ fontSize: 13, color: "#0f172a" }}>
            المشرف العام ومشرفو الجودة:
          </strong>
          <div
            style={{
              marginTop: 6,
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 12,
              color: "#334155",
            }}
          >
            {QUALITY_SUPERVISORS.map((s) => (
              <div
                key={s.email}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: "6px 10px",
                }}
              >
                <strong>{s.name}</strong> ({s.title}) —{" "}
                <span style={{ color: "#0284c7", fontWeight: 700 }}>{s.email}</span>
              </div>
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
          <strong style={{ fontSize: 13, color: "#0f172a" }}>
            مفتشو الجودة ({INSPECTOR_DIRECTORY.length}):
          </strong>
          <div
            style={{
              marginTop: 8,
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              fontSize: 12,
              color: "#334155",
            }}
          >
            {INSPECTOR_DIRECTORY.map((insp) => (
              <div
                key={insp.email}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: "6px 10px",
                  flex: "1 1 260px",
                  minWidth: 0,
                  boxSizing: "border-box",
                }}
              >
                <strong>{insp.name}</strong>{" "}
                <span style={{ color: "#64748b" }}>
                  ({insp.department} - SAP {insp.sap})
                </span>
                <div style={{ color: "#0284c7", fontWeight: 700 }}>{insp.email}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// قسم الحضور والغياب والإجازة والإضافي + العداد التراكمي وتفاصيل الأيام
// ============================================================================
function InspectorAttendanceSection({
  role,
  actorName,
  defaultDate,
  defaultShift,
  defaultHall,
  records,
  onChangeRecords,
}: {
  role: RoleType;
  actorName: string;
  defaultDate: string;
  defaultShift: string;
  defaultHall: HallName;
  records: AttendanceRecord[];
  onChangeRecords: (next: AttendanceRecord[]) => void;
}) {
  const canEdit = role === "supervisor";
  const isReadOnly = role === "manager";

  const [selectedDirectoryName, setSelectedDirectoryName] = useState(
    INSPECTOR_DIRECTORY[0]?.name || ""
  );
  const [inspectorName, setInspectorName] = useState(
    INSPECTOR_DIRECTORY[0]?.name || ""
  );
  const [inspectorEmail, setInspectorEmail] = useState(
    INSPECTOR_DIRECTORY[0]?.email || ""
  );
  const [hall, setHall] = useState<HallName>(defaultHall);
  const [date, setDate] = useState(defaultDate);
  const [shift, setShift] = useState(defaultShift || "الوردية الأولى");
  const [status, setStatus] = useState<AttendanceStatus>("حاضر");
  const [leaveType, setLeaveType] = useState("");
  const [overtimeHours, setOvertimeHours] = useState("0");
  const [notes, setNotes] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    setHall(defaultHall);
  }, [defaultHall]);

  useEffect(() => {
    if (defaultDate) setDate(defaultDate);
  }, [defaultDate]);

  useEffect(() => {
    if (defaultShift) setShift(defaultShift);
  }, [defaultShift]);

  if (role !== "supervisor" && role !== "manager") {
    return null;
  }

  function handleDirectorySelect(nextName: string) {
    setSelectedDirectoryName(nextName);
    if (!nextName) return;
    const match = INSPECTOR_DIRECTORY.find((i) => i.name === nextName);
    if (match) {
      setInspectorName(match.name);
      setInspectorEmail(match.email);
    }
  }

  function handleAddRecord(e: FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    const cleanName = inspectorName.trim();
    if (!cleanName) return;
    const cleanEmail = inspectorEmail.trim() || findInspectorEmail(cleanName);

    const newRecord: AttendanceRecord = {
      id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      inspectorName: cleanName,
      inspectorEmail: cleanEmail,
      hall,
      date: date || defaultDate,
      shift: shift || "الوردية الأولى",
      status,
      leaveType:
        status === "إجازة"
          ? leaveType.trim() || "إجازة اعتيادية"
          : leaveType.trim(),
      overtimeHours: overtimeHours.trim() || "0",
      notes: notes.trim(),
      updatedBy: actorName || "مشرف",
      updatedAt: new Date().toISOString(),
    };

    const next = [newRecord, ...records];
    onChangeRecords(next);
    saveAttendanceRecords(next);

    setLeaveType("");
    setOvertimeHours("0");
    setNotes("");
  }

  function startEdit(rec: AttendanceRecord) {
    if (!canEdit) return;
    setEditingId(rec.id);
    setEditDraft({
      ...rec,
      inspectorEmail: rec.inspectorEmail || findInspectorEmail(rec.inspectorName),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditDraft(null);
  }

  function saveEdit() {
    if (!canEdit || !editDraft) return;
    const cleanName = editDraft.inspectorName.trim();
    if (!cleanName) return;
    const cleanEmail =
      editDraft.inspectorEmail.trim() || findInspectorEmail(cleanName);

    const updated: AttendanceRecord = {
      ...editDraft,
      inspectorName: cleanName,
      inspectorEmail: cleanEmail,
      overtimeHours: editDraft.overtimeHours.trim() || "0",
      updatedBy: actorName || "مشرف",
      updatedAt: new Date().toISOString(),
    };

    const next = records.map((r) => (r.id === updated.id ? updated : r));
    onChangeRecords(next);
    saveAttendanceRecords(next);
    setEditingId(null);
    setEditDraft(null);
  }

  function deleteRecord(id: string) {
    if (!canEdit) return;
    const next = records.filter((r) => r.id !== id);
    onChangeRecords(next);
    saveAttendanceRecords(next);
  }

  const perInspectorMap = new Map<
    string,
    {
      inspectorName: string;
      inspectorEmail: string;
      presentDays: number;
      leaveDays: number;
      absentDays: number;
      missionDays: number;
      overtimeDays: number;
      overtimeHours: number;
      lastHall: HallName;
      dayEntries: AttendanceRecord[];
    }
  >();

  for (const r of records) {
    const key = r.inspectorName.trim();
    if (!key) continue;
    const otHrs = parseNum(r.overtimeHours);
    const current = perInspectorMap.get(key) || {
      inspectorName: key,
      inspectorEmail: r.inspectorEmail || findInspectorEmail(key),
      presentDays: 0,
      leaveDays: 0,
      absentDays: 0,
      missionDays: 0,
      overtimeDays: 0,
      overtimeHours: 0,
      lastHall: r.hall,
      dayEntries: [],
    };

    if (r.status === "حاضر") current.presentDays += 1;
    if (r.status === "إجازة") current.leaveDays += 1;
    if (r.status === "غياب") current.absentDays += 1;
    if (r.status === "مأمورية") current.missionDays += 1;
    if (otHrs > 0) current.overtimeDays += 1;
    current.overtimeHours += otHrs;
    current.inspectorEmail = r.inspectorEmail || current.inspectorEmail;
    current.lastHall = r.hall;
    current.dayEntries.push(r);

    perInspectorMap.set(key, current);
  }

  const inspectorCounters = Array.from(perInspectorMap.values())
    .map((c) => ({
      ...c,
      sortedDays: [...c.dayEntries].sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .sort((a, b) => a.inspectorName.localeCompare(b.inspectorName, "ar"));

  const presentCount = records.filter((r) => r.status === "حاضر").length;
  const leaveCount = records.filter((r) => r.status === "إجازة").length;
  const absentCount = records.filter((r) => r.status === "غياب").length;
  const totalOvertimeDays = records.filter(
    (r) => parseNum(r.overtimeHours) > 0
  ).length;
  const totalOvertimeHours = records.reduce(
    (sum, r) => sum + parseNum(r.overtimeHours),
    0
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
          <CalendarCheck size={20} />
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
            حضور وإجازات وإضافي المفتشين (العداد التراكمي وتفاصيل الأيام)
          </h2>
        </div>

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
            ? "صلاحية المشرف: إضافة وتعديل الحضور والغياب والإجازة والإضافي"
            : "عرض المدير: متابعة العداد وتفاصيل الأيام فقط (بدون تعديل)"}
        </span>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي أيام الحضور
          </div>
          <div
            style={{ fontSize: 20, fontWeight: 800, color: "#059669", marginTop: 4 }}
          >
            {presentCount} يوم
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي أيام الإجازات
          </div>
          <div
            style={{ fontSize: 20, fontWeight: 800, color: "#0284c7", marginTop: 4 }}
          >
            {leaveCount} يوم
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي أيام الغياب
          </div>
          <div
            style={{ fontSize: 20, fontWeight: 800, color: "#dc2626", marginTop: 4 }}
          >
            {absentCount} يوم
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            أيام / ساعات الإضافي
          </div>
          <div
            style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 6 }}
          >
            {totalOvertimeDays} يوم ({totalOvertimeHours} ساعة)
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
          عداد كل مفتش التراكمي وتفاصيل الأيام ({inspectorCounters.length} مفتش)
        </h3>

        {inspectorCounters.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
            لا توجد بيانات متراكمة بعد. أول ما تسجل حضور أو غياب أو إجازة أو إضافي لمفتش هيظهر عداده وتفاصيل أيامه هنا.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {inspectorCounters.map((c) => (
              <div
                key={c.inspectorName}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 12,
                  lineHeight: 1.75,
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                    paddingBottom: 6,
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 14 }}>{c.inspectorName}</strong>
                    <span style={{ color: "#0284c7", marginRight: 8, fontWeight: 700 }}>
                      {c.inspectorEmail}
                    </span>
                    <span style={{ color: "#64748b", marginRight: 8 }}>
                      ({c.lastHall} — {c.sortedDays.length} يوم مسجل)
                    </span>
                  </div>

                  <div style={{ fontWeight: 700 }}>
                    حضور:{" "}
                    <span style={{ color: "#059669" }}>{c.presentDays} يوم</span> |
                    إجازة:{" "}
                    <span style={{ color: "#0284c7" }}>{c.leaveDays} يوم</span> |
                    غياب:{" "}
                    <span style={{ color: "#dc2626" }}>{c.absentDays} يوم</span> |
                    إضافي: <span>{c.overtimeDays} يوم</span> (
                    <span>{c.overtimeHours} ساعة</span>)
                    {c.missionDays > 0 ? ` | مأمورية: ${c.missionDays} يوم` : ""}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {c.sortedDays.map((d) => {
                    const ot = parseNum(d.overtimeHours);
                    return (
                      <div
                        key={d.id}
                        style={{
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: 8,
                          padding: "6px 10px",
                          color: "#334155",
                        }}
                      >
                        <strong>{d.date}</strong> ({d.shift} — {d.hall}):{" "}
                        <strong>{d.status}</strong>
                        {d.leaveType ? ` — نوع الإجازة: ${d.leaveType}` : ""}
                        {ot > 0 ? ` — إضافي: ${ot} ساعة` : " — بدون إضافي"}
                        {d.notes ? ` — ملاحظات: ${d.notes}` : ""}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {canEdit ? (
        <form
          onSubmit={handleAddRecord}
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 14,
            marginBottom: 16,
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
            <label style={fieldBoxStyle}>
              <span>اختيار سريع من المفتشين</span>
              <select
                value={selectedDirectoryName}
                onChange={(e) => handleDirectorySelect(e.target.value)}
                style={inputControlStyle}
              >
                <option value="">إدخال يدوي</option>
                {INSPECTOR_DIRECTORY.map((insp) => (
                  <option key={insp.sap} value={insp.name}>
                    {insp.name} ({insp.department} - SAP {insp.sap})
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldBoxStyle}>
              <span>اسم المفتش</span>
              <input
                type="text"
                value={inspectorName}
                onChange={(e) => {
                  const val = e.target.value;
                  setInspectorName(val);
                  setInspectorEmail(findInspectorEmail(val));
                }}
                placeholder="اسم المفتش"
                style={inputControlStyle}
              />
            </label>

            <label style={fieldBoxStyle}>
              <span>إيميل المفتش</span>
              <input
                type="email"
                value={inspectorEmail}
                onChange={(e) => setInspectorEmail(e.target.value)}
                placeholder="inspector@chloride-qms.local"
                style={inputControlStyle}
              />
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
            <label style={fieldBoxStyle}>
              <span>الصالة</span>
              <select
                value={hall}
                onChange={(e) => setHall(e.target.value as HallName)}
                style={inputControlStyle}
              >
                {HALLS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldBoxStyle}>
              <span>التاريخ</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={inputControlStyle}
              />
            </label>

            <label style={fieldBoxStyle}>
              <span>الوردية</span>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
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
              <span>الحالة</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
                style={inputControlStyle}
              >
                {ATTENDANCE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
            <label style={fieldBoxStyle}>
              <span>نوع الإجازة (إن وجدت)</span>
              <input
                type="text"
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                placeholder="اعتيادية / عارضة / مرضية"
                style={inputControlStyle}
              />
            </label>

            <label style={fieldBoxStyle}>
              <span>ساعات الإضافي</span>
              <input
                type="number"
                step="0.5"
                min="0"
                value={overtimeHours}
                onChange={(e) => setOvertimeHours(e.target.value)}
                placeholder="0"
                style={inputControlStyle}
              />
            </label>

            <label style={fieldBoxStyle}>
              <span>ملاحظات</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ملاحظة إضافية..."
                style={inputControlStyle}
              />
            </label>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" style={primaryBtnStyle}>
              <Plus size={16} />
              <span>حفظ سجل المفتش وتحديث العداد</span>
            </button>
          </div>
        </form>
      ) : null}

      {records.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
          لا توجد سجلات حضور أو غياب أو إجازة أو إضافي مسجلة حتى الآن.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {records.map((rec) => {
            const isEditingThis = canEdit && editingId === rec.id && editDraft;

            return (
              <div
                key={rec.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 12,
                  background: "#f8fafc",
                }}
              >
                {isEditingThis ? (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 10,
                        marginBottom: 10,
                      }}
                    >
                      <input
                        type="text"
                        value={editDraft.inspectorName}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            inspectorName: e.target.value,
                          })
                        }
                        style={{
                          ...inputControlStyle,
                          flex: "1 1 150px",
                          width: "auto",
                        }}
                      />
                      <input
                        type="email"
                        value={editDraft.inspectorEmail}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            inspectorEmail: e.target.value,
                          })
                        }
                        placeholder="الإيميل"
                        style={{
                          ...inputControlStyle,
                          flex: "1 1 190px",
                          width: "auto",
                        }}
                      />
                      <select
                        value={editDraft.status}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            status: e.target.value as AttendanceStatus,
                          })
                        }
                        style={{
                          ...inputControlStyle,
                          flex: "1 1 120px",
                          width: "auto",
                        }}
                      >
                        {ATTENDANCE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editDraft.leaveType}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, leaveType: e.target.value })
                        }
                        placeholder="نوع الإجازة"
                        style={{
                          ...inputControlStyle,
                          flex: "1 1 130px",
                          width: "auto",
                        }}
                      />
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={editDraft.overtimeHours}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            overtimeHours: e.target.value,
                          })
                        }
                        placeholder="ساعات الإضافي"
                        style={{
                          ...inputControlStyle,
                          flex: "1 1 110px",
                          width: "auto",
                        }}
                      />
                      <input
                        type="text"
                        value={editDraft.notes}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, notes: e.target.value })
                        }
                        placeholder="ملاحظات"
                        style={{
                          ...inputControlStyle,
                          flex: "1 1 160px",
                          width: "auto",
                        }}
                      />
                    </div>
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        style={primaryBtnStyle}
                        onClick={saveEdit}
                      >
                        <Check size={15} />
                        <span>حفظ التعديل</span>
                      </button>
                      <button
                        type="button"
                        style={secondaryBtnStyle}
                        onClick={cancelEdit}
                      >
                        <X size={15} />
                        <span>إلغاء</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 13, lineHeight: 1.7 }}>
                      <strong>{rec.inspectorName}</strong>{" "}
                      <span style={{ color: "#0284c7", fontWeight: 700 }}>
                        ({rec.inspectorEmail || findInspectorEmail(rec.inspectorName)})
                      </span>{" "}
                      | <strong>الصالة:</strong> {rec.hall} |{" "}
                      <strong>التاريخ:</strong> {rec.date} |{" "}
                      <strong>الوردية:</strong> {rec.shift}
                      <div style={{ fontSize: 12, color: "#334155" }}>
                        <strong>الحالة:</strong> {rec.status}
                        {rec.leaveType ? ` (${rec.leaveType})` : ""} |{" "}
                        <strong>الإضافي:</strong> {rec.overtimeHours || "0"} ساعة
                        {rec.notes ? ` | ملاحظات: ${rec.notes}` : ""}
                      </div>
                    </div>

                    {canEdit && !isReadOnly ? (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          style={secondaryBtnStyle}
                          onClick={() => startEdit(rec)}
                        >
                          <Edit3 size={14} />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          style={secondaryBtnStyle}
                          onClick={() => deleteRecord(rec.id)}
                          aria-label={`حذف ${rec.inspectorName}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ============================================================================
// داتا داشبورد تحليلية يومية + رصد زيادة التوالف للمدير والمشرفين
// ============================================================================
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

  const dayMap = new Map<
    string,
    {
      date: string;
      totalScrap: number;
      totalGood: number;
      totalQty: number;
      criticalCount: number;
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
      criticalCount: 0,
      itemsCount: 0,
      shifts: new Set<string>(),
      halls: new Set<string>(),
    };
    existing.totalScrap += row.numericScrap;
    existing.totalGood += row.numericGood;
    existing.totalQty += row.numericQty;
    existing.criticalCount += row.critical ? 1 : 0;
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
      const pctIncrease =
        prev && prev.totalScrap > 0
          ? Math.round(((day.totalScrap - prev.totalScrap) / prev.totalScrap) * 100)
          : null;
      const isIncreased = prev ? day.totalScrap > prev.totalScrap : false;
      const scrapRate = formatScrapRate(
        day.totalScrap,
        day.totalGood + day.totalQty
      );
      return {
        ...day,
        prevScrap: prev ? prev.totalScrap : null,
        diffFromPrev,
        pctIncrease,
        isIncreased,
        scrapRate,
      };
    });

  const shiftSummary = SHIFTS.map((shiftName) => {
    const rowsForShift = filteredRows.filter((r) => r.shift === shiftName);
    const scrap = rowsForShift.reduce((s, r) => s + r.numericScrap, 0);
    const good = rowsForShift.reduce((s, r) => s + r.numericGood, 0);
    const qty = rowsForShift.reduce((s, r) => s + r.numericQty, 0);
    const critical = rowsForShift.filter((r) => r.critical).length;
    return {
      shiftName,
      scrap,
      good,
      qty,
      critical,
      count: rowsForShift.length,
      rate: formatScrapRate(scrap, good + qty),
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

  const modelScrapMap = new Map<string, number>();
  for (const row of filteredRows) {
    if (!row.model) continue;
    modelScrapMap.set(
      row.model,
      (modelScrapMap.get(row.model) || 0) + row.numericScrap
    );
  }
  const topScrapModel = Array.from(modelScrapMap.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const roleTitle = role === "manager" ? "للمدير" : "للمشرفين";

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
            داتا داشبورد تحليل التوالف والأداء اليومي {roleTitle}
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
            توالف بزيادة (+{latestDay.diffFromPrev}) عن اليوم السابق ({latestDay.prevScrap})
            {latestDay.pctIncrease !== null ? ` (${latestDay.pctIncrease}%)` : ""} — نسبة
            التوالف {latestDay.scrapRate}.
          </span>
        </div>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي التوالف
          </div>
          <div
            style={{ fontSize: 22, fontWeight: 800, color: "#dc2626", marginTop: 4 }}
          >
            {totalScrapAll}
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            نسبة التوالف العامة
          </div>
          <div
            style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}
          >
            {overallScrapRate}
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            الإنتاج السليم (التجميع)
          </div>
          <div
            style={{ fontSize: 22, fontWeight: 800, color: "#059669", marginTop: 4 }}
          >
            {totalGoodAll}
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            عيوب حرجة / أعلى طراز
          </div>
          <div
            style={{ fontSize: 14, fontWeight: 800, color: "#0f172a", marginTop: 6 }}
          >
            {totalCriticalAll} حرج |{" "}
            {topScrapModel ? `${topScrapModel[0]} (${topScrapModel[1]})` : "—"}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 18,
        }}
      >
        {shiftSummary.map((sh) => (
          <div
            key={sh.shiftName}
            style={{
              flex: "1 1 210px",
              minWidth: 0,
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 12,
              background: "#ffffff",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 6,
              }}
            >
              <strong style={{ fontSize: 13 }}>{sh.shiftName}</strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: "#f1f5f9",
                }}
              >
                {sh.count} بند
              </span>
            </div>
            <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.7 }}>
              توالف: <strong style={{ color: "#dc2626" }}>{sh.scrap}</strong> | نسبة:{" "}
              <strong>{sh.rate}</strong> | سليم: <strong>{sh.good}</strong>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 14,
          marginBottom: 18,
          background: "#f8fafc",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <TrendingUp size={17} />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
            تحليل تطور التوالف والإنتاج يوم بيوم ({dailySeries.length} يوم)
          </h3>
        </div>

        {dailySeries.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
            لا توجد تقارير مسجلة بعد. أي تقرير جديد بيتسجّل هيظهر تحليله هنا فوراً.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
                    padding: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 13 }}>التاريخ: {day.date}</strong>
                      <span
                        style={{ fontSize: 12, color: "#64748b", marginRight: 10 }}
                      >
                        الورديات: {Array.from(day.shifts).join("، ") || "—"} |
                        الصالات: {Array.from(day.halls).join("، ") || "—"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 8,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ color: "#dc2626" }}>
                        توالف: {day.totalScrap}
                      </span>
                      <span style={{ color: "#0284c7" }}>
                        نسبة: {day.scrapRate}
                      </span>
                      <span style={{ color: "#059669" }}>
                        سليم: {day.totalGood}
                      </span>
                      <span style={{ color: "#334155" }}>
                        بنود: {day.itemsCount}
                      </span>
                      {day.prevScrap !== null ? (
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: day.isIncreased ? "#fee2e2" : "#dcfce7",
                            color: day.isIncreased ? "#991b1b" : "#166534",
                          }}
                        >
                          {day.isIncreased
                            ? `زيادة +${day.diffFromPrev}${
                                day.pctIncrease !== null ? ` (${day.pctIncrease}%)` : ""
                              }`
                            : day.diffFromPrev < 0
                            ? `انخفاض ${day.diffFromPrev}`
                            : "ثابت"}
                        </span>
                      ) : (
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "#e2e8f0",
                            color: "#334155",
                          }}
                        >
                          بداية القياس
                        </span>
                      )}
                    </div>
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

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {HALLS.filter(
          (h) => selectedHallFilter === "الكل" || selectedHallFilter === h
        ).map((hall) => {
          const rows = filteredRows.filter((x) => x.hall === hall);
          const hallScrap = rows.reduce((s, r) => s + r.numericScrap, 0);
          const hallGood = rows.reduce((s, r) => s + r.numericGood, 0);
          const hallQty = rows.reduce((s, r) => s + r.numericQty, 0);

          return (
            <div
              key={hall}
              style={{
                flex: "1 1 380px",
                minWidth: 0,
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: 14,
                background: "#f8fafc",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>{hall}</h3>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#dc2626" }}>
                  توالف الصالة: {hallScrap}
                  {hall === "صالة التجميع" ? ` | سليم: ${hallGood}` : ""}
                  {hall === "صالة التصنيع" || hall === "قسم التغليف"
                    ? ` | كمية: ${hallQty}`
                    : ""}
                </span>
              </div>

              {rows.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  لا توجد بيانات مسجلة لهذه الصالة حتى الآن.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {rows.map((row) => (
                    <div
                      key={row.id}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                        borderRadius: 10,
                        padding: 10,
                        fontSize: 12,
                        lineHeight: 1.75,
                      }}
                    >
                      <div
                        style={{ marginBottom: 4, color: "#0f172a", fontWeight: 700 }}
                      >
                        التاريخ: {row.date} | الوردية: {row.shift}
                      </div>
                      <div>
                        <strong>الطراز:</strong> {row.model || "—"}
                        {hall === "صالة التجميع" ? (
                          <>
                            {" | "}
                            <strong>الخط:</strong> {row.line || "—"}
                            {" | "}
                            <strong>الإنتاج السليم:</strong> {row.goodOutput || "—"}
                            {" | "}
                            <strong>عدد التوالف:</strong> {row.scrapCount || "—"}
                            {" | "}
                            <strong>التوالف:</strong> {row.scrap || "—"}
                            {" | "}
                            <strong>العيوب:</strong> {row.defect || "—"}
                          </>
                        ) : null}
                        {hall === "صالة الشحن" ? (
                          <>
                            {" | "}
                            <strong>التوالف:</strong> {row.scrap || "—"}
                            {" | "}
                            <strong>العيوب:</strong> {row.defect || "—"}
                          </>
                        ) : null}
                        {hall === "صالة التصنيع" ? (
                          <>
                            {" | "}
                            <strong>الماكينة:</strong> {row.machine || "—"}
                            {" | "}
                            <strong>العيوب:</strong> {row.defect || "—"}
                            {" | "}
                            <strong>التوالف:</strong> {row.scrap || "—"}
                            {" | "}
                            <strong>الهولد:</strong> {row.hold || "—"}
                            {" | "}
                            <strong>الكمية:</strong> {row.quantity || "—"}
                          </>
                        ) : null}
                        {hall === "قسم التغليف" ? (
                          <>
                            {" | "}
                            <strong>العيوب:</strong> {row.defect || "—"}
                            {" | "}
                            <strong>الكمية:</strong> {row.quantity || "—"}
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function NewReport() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [session, setSession] = useState<ActiveSession | null>(null);

  const currentRole: RoleType = session?.role || "inspector";
  const canViewDashboard =
    currentRole === "manager" || currentRole === "supervisor";
  const canManageCatalog =
    currentRole === "manager" || currentRole === "supervisor";

  const [models, setModels] = useState<string[]>(DEFAULT_MODELS);
  const [defects, setDefects] = useState<string[]>(DEFAULT_DEFECTS);
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(
    []
  );
  const [showCatalogManager, setShowCatalogManager] = useState(false);

  const [newModelInput, setNewModelInput] = useState("");
  const [editingModelIndex, setEditingModelIndex] = useState<number | null>(null);
  const [editingModelValue, setEditingModelValue] = useState("");

  const [newDefectInput, setNewDefectInput] = useState("");
  const [editingDefectIndex, setEditingDefectIndex] = useState<number | null>(null);
  const [editingDefectValue, setEditingDefectValue] = useState("");

  const [reportDate, setReportDate] = useState(todayStr);
  const [shift, setShift] = useState("الوردية الأولى");
  const [area, setArea] = useState<HallName>("صالة التجميع");
  const [items, setItems] = useState<InspectionItem[]>(() => [
    createEmptyItem("صالة التجميع", "N80L CACB", "عيب شحن / ضعف جهد"),
  ]);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const currentSession = loadSession();
    setSession(currentSession);

    const allowedCatalog =
      currentSession?.role === "manager" || currentSession?.role === "supervisor";
    setShowCatalogManager(allowedCatalog);

    const loadedModels = loadStringList(MODELS_KEY, DEFAULT_MODELS);
    const loadedDefects = loadStringList(DEFECTS_KEY, DEFAULT_DEFECTS);
    setModels(loadedModels);
    setDefects(loadedDefects);
    setSavedReports(loadSavedReports());
    setAttendanceRecords(loadAttendanceRecords());

    setItems((prev) =>
      prev.map((item, idx) =>
        idx === 0
          ? {
              ...item,
              hall: "صالة التجميع",
              model: item.model || loadedModels[0] || "",
              defect: item.defect || loadedDefects[0] || "",
            }
          : item
      )
    );
  }, []);

  function handleSelectHall(nextHall: HallName) {
    setArea(nextHall);
    setItems((prev) => prev.map((it) => ({ ...it, hall: nextHall })));
  }

  function updateModels(next: string[]) {
    setModels(next);
    saveStringList(MODELS_KEY, next);
  }

  function updateDefects(next: string[]) {
    setDefects(next);
    saveStringList(DEFECTS_KEY, next);
  }

  function handleAddModel(e: FormEvent) {
    e.preventDefault();
    if (!canManageCatalog) return;
    const clean = newModelInput.trim();
    if (!clean) return;
    if (models.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: "error", text: "هذا الطراز مضاف بالفعل." });
      return;
    }
    updateModels([...models, clean]);
    setNewModelInput("");
    setFeedback({ type: "success", text: `تم إضافة الطراز "${clean}" بنجاح.` });
  }

  function handleSaveModelEdit(index: number) {
    if (!canManageCatalog) return;
    const clean = editingModelValue.trim();
    if (!clean) return;
    const oldModel = models[index];
    updateModels(models.map((m, i) => (i === index ? clean : m)));
    setItems((prev) =>
      prev.map((item) => (item.model === oldModel ? { ...item, model: clean } : item))
    );
    setEditingModelIndex(null);
    setEditingModelValue("");
    setFeedback({ type: "success", text: `تم تعديل الطراز إلى "${clean}".` });
  }

  function handleDeleteModel(index: number) {
    if (!canManageCatalog) return;
    const target = models[index];
    updateModels(models.filter((_, i) => i !== index));
    if (editingModelIndex === index) setEditingModelIndex(null);
    setFeedback({ type: "success", text: `تم حذف الطراز "${target}".` });
  }

  function handleAddDefect(e: FormEvent) {
    e.preventDefault();
    if (!canManageCatalog) return;
    const clean = newDefectInput.trim();
    if (!clean) return;
    if (defects.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: "error", text: "هذا العيب مضاف بالفعل." });
      return;
    }
    updateDefects([...defects, clean]);
    setNewDefectInput("");
    setFeedback({ type: "success", text: `تم إضافة العيب "${clean}" بنجاح.` });
  }

  function handleSaveDefectEdit(index: number) {
    if (!canManageCatalog) return;
    const clean = editingDefectValue.trim();
    if (!clean) return;
    const oldDefect = defects[index];
    updateDefects(defects.map((d, i) => (i === index ? clean : d)));
    setItems((prev) =>
      prev.map((item) => (item.defect === oldDefect ? { ...item, defect: clean } : item))
    );
    setEditingDefectIndex(null);
    setEditingDefectValue("");
    setFeedback({ type: "success", text: `تم تعديل العيب إلى "${clean}".` });
  }

  function handleDeleteDefect(index: number) {
    if (!canManageCatalog) return;
    const target = defects[index];
    updateDefects(defects.filter((_, i) => i !== index));
    if (editingDefectIndex === index) setEditingDefectIndex(null);
    setFeedback({ type: "success", text: `تم حذف العيب "${target}".` });
  }

  function handleAddItem() {
    setItems((prev) => [
      ...prev,
      createEmptyItem(area, models[0] || "", defects[0] || ""),
    ]);
  }

  function handleRemoveItem(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  }

  function handleItemChange<K extends keyof InspectionItem>(
    id: string,
    field: K,
    value: InspectionItem[K]
  ) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  function persistReport(status: "draft" | "submitted") {
    if (!reportDate || !shift || !area) {
      setFeedback({
        type: "error",
        text: "من فضلك حدد تاريخ التقرير والوردية والصالة.",
      });
      return;
    }

    const normalizedItems = items.map((it) => ({ ...it, hall: area }));

    const record: SavedReport = {
      id: `RPT-${Date.now()}`,
      status,
      date: reportDate,
      shift,
      area,
      createdBy: session?.name || "مستخدم",
      createdByRole: currentRole,
      items: normalizedItems,
      savedAt: new Date().toISOString(),
    };

    try {
      const existing = loadSavedReports();
      const nextList = [record, ...existing];
      localStorage.setItem(REPORTS_KEY, JSON.stringify(nextList));
      setSavedReports(nextList);
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }

    setFeedback({
      type: "success",
      text:
        status === "draft"
          ? `تم حفظ تقرير (${area} — ${shift} — ${reportDate}) كمسودة وتحديث التحليل.`
          : `تم تقديم وحفظ تقرير (${area} — ${shift} — ${reportDate}) وتحديث التحليل.`,
    });
  }

  const matchedMember = ALL_QUALITY_MEMBERS.find(
    (m) =>
      (session?.email &&
        m.email.toLowerCase() === session.email.trim().toLowerCase()) ||
      (session?.name && m.name.trim() === session.name.trim())
  );

  const roleLabel =
    matchedMember?.title ||
    (currentRole === "manager"
      ? "مدير الجودة"
      : currentRole === "supervisor"
      ? "مشرف الجودة"
      : "مفتش الجودة");

  return (
    <div
      dir="rtl"
      style={{
        maxWidth: 980,
        margin: "0 auto",
        padding: "16px 14px 40px",
        color: "#0f172a",
        boxSizing: "border-box",
      }}
    >
      <div style={{ marginBottom: 12 }}>
        <Link
          to="/reports"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            fontWeight: 700,
            color: "#334155",
            textDecoration: "none",
          }}
        >
          <span>تقارير الفحص</span>
          <ArrowLeft size={16} />
        </Link>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 1,
              color: "#0284c7",
              marginBottom: 4,
            }}
          >
            DAILY QUALITY INSPECTION
          </div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            تقرير فحص جديد
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
            المستخدم الحالي: <strong>{session?.name || "مستخدم"}</strong> ({roleLabel})
          </p>
        </div>

        {canManageCatalog ? (
          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => setShowCatalogManager((prev) => !prev)}
          >
            <Settings2 size={16} />
            <span>
              {showCatalogManager
                ? "إخفاء إدارة الطرازات والعيوب"
                : "إدارة الطرازات والعيوب"}
            </span>
          </button>
        ) : (
          <span
            style={{
              padding: "6px 12px",
              borderRadius: 999,
              background: "#e2e8f0",
              color: "#334155",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            وضع المفتش: اختيار الصالة وتسجيل الفحص
          </span>
        )}
      </div>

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

      {canViewDashboard ? (
        <AnalyticsAndHallsDashboard reports={savedReports} role={currentRole} />
      ) : null}

      <InspectorAttendanceSection
        role={currentRole}
        actorName={session?.name || "مستخدم"}
        defaultDate={reportDate}
        defaultShift={shift}
        defaultHall={area}
        records={attendanceRecords}
        onChangeRecords={setAttendanceRecords}
      />

      <QualityTeamDirectoryCard role={currentRole} />

      {canManageCatalog && showCatalogManager ? (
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
              إضافة وتعديل الطرازات والعيوب ({roleLabel})
            </h2>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            <div
              style={{
                flex: "1 1 320px",
                minWidth: 0,
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 14,
                background: "#f8fafc",
                boxSizing: "border-box",
              }}
            >
              <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800 }}>
                طرازات البطاريات ({models.length})
              </h3>

              <form
                onSubmit={handleAddModel}
                style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}
              >
                <input
                  type="text"
                  value={newModelInput}
                  onChange={(e) => setNewModelInput(e.target.value)}
                  placeholder="مثال: N80L CACB"
                  style={{ ...inputControlStyle, flex: "1 1 160px", width: "auto" }}
                />
                <button type="submit" style={primaryBtnStyle}>
                  <Plus size={15} />
                  <span>إضافة</span>
                </button>
              </form>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {models.map((model, index) => (
                  <div
                    key={`${model}-${index}`}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "8px 10px",
                      borderRadius: 10,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {editingModelIndex === index ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, width: "100%" }}>
                        <input
                          type="text"
                          value={editingModelValue}
                          onChange={(e) => setEditingModelValue(e.target.value)}
                          style={{
                            ...inputControlStyle,
                            flex: "1 1 140px",
                            width: "auto",
                            padding: "6px 8px",
                          }}
                        />
                        <button
                          type="button"
                          style={primaryBtnStyle}
                          onClick={() => handleSaveModelEdit(index)}
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          style={secondaryBtnStyle}
                          onClick={() => setEditingModelIndex(null)}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{model}</span>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            style={secondaryBtnStyle}
                            onClick={() => {
                              setEditingModelIndex(index);
                              setEditingModelValue(model);
                            }}
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            style={secondaryBtnStyle}
                            onClick={() => handleDeleteModel(index)}
                            aria-label={`حذف ${model}`}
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

            <div
              style={{
                flex: "1 1 320px",
                minWidth: 0,
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 14,
                background: "#f8fafc",
                boxSizing: "border-box",
              }}
            >
              <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800 }}>
                أنواع / أكواد العيوب ({defects.length})
              </h3>

              <form
                onSubmit={handleAddDefect}
                style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}
              >
                <input
                  type="text"
                  value={newDefectInput}
                  onChange={(e) => setNewDefectInput(e.target.value)}
                  placeholder="مثال: عيب شحن / ضعف جهد"
                  style={{ ...inputControlStyle, flex: "1 1 160px", width: "auto" }}
                />
                <button type="submit" style={primaryBtnStyle}>
                  <Plus size={15} />
                  <span>إضافة</span>
                </button>
              </form>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {defects.map((defect, index) => (
                  <div
                    key={`${defect}-${index}`}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "8px 10px",
                      borderRadius: 10,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {editingDefectIndex === index ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, width: "100%" }}>
                        <input
                          type="text"
                          value={editingDefectValue}
                          onChange={(e) => setEditingDefectValue(e.target.value)}
                          style={{
                            ...inputControlStyle,
                            flex: "1 1 140px",
                            width: "auto",
                            padding: "6px 8px",
                          }}
                        />
                        <button
                          type="button"
                          style={primaryBtnStyle}
                          onClick={() => handleSaveDefectEdit(index)}
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          style={secondaryBtnStyle}
                          onClick={() => setEditingDefectIndex(null)}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{defect}</span>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            style={secondaryBtnStyle}
                            onClick={() => {
                              setEditingDefectIndex(index);
                              setEditingDefectValue(defect);
                            }}
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            style={secondaryBtnStyle}
                            onClick={() => handleDeleteDefect(index)}
                            aria-label={`حذف ${defect}`}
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
          <ClipboardList size={19} />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>بيانات التقرير</h2>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 20 }}>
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
              onChange={(e) => setShift(e.target.value)}
              style={inputControlStyle}
            >
              <option value="">اختر الوردية</option>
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
              onChange={(e) => handleSelectHall(e.target.value as HallName)}
              style={inputControlStyle}
            >
              {HALLS.map((hall) => (
                <option key={hall} value={hall}>
                  {hall}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
            بنود الفحص — {area} ({shift || "بدون وردية"} | {reportDate || "بدون تاريخ"})
          </h2>
          <button type="button" style={secondaryBtnStyle} onClick={handleAddItem}>
            <Plus size={16} />
            <span>إضافة بند</span>
          </button>
        </div>

        {items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              padding: 16,
              marginBottom: 16,
              background: "#f8fafc",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <strong style={{ fontSize: 14 }}>
                بند فحص #{idx + 1} — {area} ({shift} — {reportDate})
              </strong>
              {items.length > 1 ? (
                <button
                  type="button"
                  style={secondaryBtnStyle}
                  onClick={() => handleRemoveItem(item.id)}
                >
                  <Trash2 size={14} />
                  <span>حذف البند</span>
                </button>
              ) : null}
            </div>

            <HallFields
              item={item}
              hall={area}
              models={models}
              defects={defects}
              onChange={(field, value) => handleItemChange(item.id, field, value)}
            />

            <div style={{ marginBottom: 14 }}>
              <label style={{ ...fieldBoxStyle, flex: "none", width: "100%" }}>
                <span>ملاحظات الفحص</span>
                <textarea
                  rows={3}
                  value={item.notes}
                  onChange={(e) => handleItemChange(item.id, "notes", e.target.value)}
                  placeholder="وصف الملاحظة أو العيب..."
                  style={{ ...inputControlStyle, resize: "vertical" }}
                />
              </label>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ ...fieldBoxStyle, flex: "none", width: "100%" }}>
                <span>تفاصيل الحجز</span>
                <textarea
                  rows={2}
                  value={item.holdDetails}
                  onChange={(e) => handleItemChange(item.id, "holdDetails", e.target.value)}
                  placeholder="الكمية المحجوزة والإجراء المتخذ..."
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
                padding: 16,
                borderRadius: 12,
                border: "1.5px dashed #94a3b8",
                background: "#ffffff",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <Camera size={22} />
              <span style={{ fontSize: 13, fontWeight: 700 }}>
                {item.photoNames.length > 0
                  ? `تم اختيار ${item.photoNames.length} صورة: ${item.photoNames.join("، ")}`
                  : "إرفاق صور العيوب"}
              </span>
              <small style={{ fontSize: 12, color: "#64748b" }}>
                اختر صور العيوب من الجهاز
              </small>
              <input
                type="file"
                accept="image/*"
                multiple
                style={{ display: "none" }}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  handleItemChange(
                    item.id,
                    "photoNames",
                    files.map((f) => f.name)
                  );
                }}
              />
            </label>
          </div>
        ))}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 10,
            paddingTop: 8,
          }}
        >
          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => persistReport("draft")}
          >
            <Save size={17} />
            <span>حفظ كمسودة</span>
          </button>
          <button
            type="button"
            style={primaryBtnStyle}
            onClick={() => persistReport("submitted")}
          >
            <Send size={17} />
            <span>تقديم التقرير</span>
          </button>
        </div>
      </section>
    </div>
  );
}
