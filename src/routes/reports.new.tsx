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
          </
