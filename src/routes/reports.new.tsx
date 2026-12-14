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

function ManagerHallsOverview({ reports }: { reports: SavedReport[] }) {
  const flatRows = reports.flatMap((r) =>
    (Array.isArray(r.items) ? r.items : []).map((it) => ({
      ...it,
      hall: it.hall || r.area || "صالة التجميع",
      date: r.date || "—",
      shift: r.shift || "—",
    }))
  );

  return (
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
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
          ملخص الصالات والأقسام للمدير (بالوردية والتاريخ)
        </h2>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
          إجمالي البنود المسجلة: {flatRows.length}
        </span>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {HALLS.map((hall) => {
          const rows = flatRows.filter((x) => x.hall === hall);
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
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>{hall}</h3>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "#e2e8f0",
                  }}
                >
                  {rows.length} بند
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

  const isManager = session?.role === "manager";
  const canManageCatalog =
    session?.role === "manager" || session?.role === "supervisor";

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
      createdByRole: session?.role || "inspector",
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
          ? `تم حفظ تقرير (${area} — ${shift} — ${reportDate}) كمسودة.`
          : `تم تقديم وحفظ تقرير (${area} — ${shift} — ${reportDate}).`,
    });
  }

  const roleLabel =
    session?.role === "manager"
      ? "مدير"
      : session?.role === "supervisor"
      ? "مشرف"
      : "مفتش";

  return (
    <div
      dir="rtl"
      style={{
        maxWidth: 960,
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

      {isManager ? <ManagerHallsOverview reports={savedReports} /> : null}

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
                  style={{ ...inputControlStyle, flex: "1 1 160px", width: "auto"
