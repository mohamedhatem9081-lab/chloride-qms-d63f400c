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

  // تجميع حسب اليوم (مرتب تصاعدياً من الأقدم للأحدث لقياس زيادة كل يوم)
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
      return {
        ...day,
        prevScrap: prev ? prev.totalScrap : null,
        diffFromPrev,
        pctIncrease,
        isIncreased,
      };
    });

  const totalScrapAll = filteredRows.reduce((s, r) => s + r.numericScrap, 0);
  const totalGoodAll = filteredRows.reduce((s, r) => s + r.numericGood, 0);
  const totalCriticalAll = filteredRows.filter((r) => r.critical).length;

  const latestDay =
    dailySeries.length > 0 ? dailySeries[dailySeries.length - 1] : null;
  const maxScrapInSeries = Math.max(
    1,
    ...dailySeries.map((d) => d.totalScrap)
  );

  // أكثر طراز وصالة في التوالف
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
            style={{ ...inputControlStyle, width: "auto", padding: "7px 10px", fontSize: 12 }}
          >
            <option value="الكل">كل الورديات</option>
            <option value="الوردية الأولى">الوردية الأولى</option>
            <option value="الوردية الثانية">الوردية الثانية</option>
            <option value="الوردية الثالثة">الوردية الثالثة</option>
          </select>

          <select
            value={selectedHallFilter}
            onChange={(e) => setSelectedHallFilter(e.target.value)}
            style={{ ...inputControlStyle, width: "auto", padding: "7px 10px", fontSize: 12 }}
          >
            <option value="الكل">كل الصالات</option>
            {HALLS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* تنبيه زيادة التوالف */}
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
            {latestDay.pctIncrease !== null ? ` (${latestDay.pctIncrease}%)` : ""}.
          </span>
        </div>
      ) : null}

      {/* مؤشرات سريعة */}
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
            الإنتاج السليم (التجميع)
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#059669", marginTop: 4 }}>
            {totalGoodAll}
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            عيوب حرجة
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#b45309", marginTop: 4 }}>
            {totalCriticalAll}
          </div>
        </div>

        <div style={kpiCardStyle}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            أعلى طراز توالفاً
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>
            {topScrapModel ? `${topScrapModel[0]} (${topScrapModel[1]})` : "لا يوجد"}
          </div>
        </div>
      </div>

      {/* تحليل كل يوم بيتضاف */}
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
                      <span style={{ fontSize: 12, color: "#64748b", marginRight: 10 }}>
                        الورديات: {Array.from(day.shifts).join("، ") || "—"} | الصالات:{" "}
                        {Array.from(day.halls).join("، ") || "—"}
                      </span>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 12, fontWeight: 700 }}>
                      <span style={{ color: "#dc2626" }}>
                        توالف: {day.totalScrap}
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

                  {/* شريط بصري لزيادة التوالف */}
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

      {/* تفاصيل كل صالة بالوردية والتاريخ */}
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
                      <div style={{ marginBottom: 4, color: "#0f172a", fontWeight: 700 }}>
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

  const roleLabel =
    currentRole === "manager"
      ? "مدير"
      : currentRole === "supervisor"
      ? "مشرف"
      : "مفتش";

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
                          style={{ ...inputControlStyle, flex: "1 1 140px", width: "auto", padding: "6px 8px" }}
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
                          style={{ ...inputControlStyle, flex: "1 1 140px", width: "auto", padding: "6px 8px" }}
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
              <option value="الوردية الأولى">الوردية الأولى</option>
              <option value="الوردية الثانية">الوردية الثانية</option>
              <option value="الوردية الثالثة">الوردية الثالثة</option>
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
