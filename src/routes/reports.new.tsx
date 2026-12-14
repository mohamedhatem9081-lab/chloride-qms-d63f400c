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
} from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { pageMeta } from "@/lib/page-meta";

const SESSION_KEY = "chloride_qms_session_v5";
const MODELS_KEY = "chloride_qms_models_v1";
const DEFECTS_KEY = "chloride_qms_defects_v1";
const REPORTS_KEY = "chloride_qms_reports_v1";

const DEFAULT_MODELS = ["N80L CACB", "N80 LGACB", "N50 LGACB"];

const DEFAULT_DEFECTS = [
  "عيب شحن / ضعف جهد",
  "تسريب حمض أو شروخ في الصندوق",
  "عيب أقطاب / لحام داخلي",
  "عيب ليبل أو ترميز / مظهر خارجي",
  "بطارية مرتجعة تحتاج فحص تفصيلي",
];

const SHIFTS = ["الوردية الأولى", "الوردية الثانية", "الوردية الثالثة"] as const;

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
      count
