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
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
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

type InspectionItem = {
  id: string;
  machine: string;
  model: string;
  defect: string;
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
  area: string;
  createdBy: string;
  createdByRole: RoleType;
  items: InspectionItem[];
  savedAt: string;
};

export const Route = createFileRoute("/reports/new")({
  head: () => pageMeta("تقرير فحص جديد"),
  component: NewReport,
});

function createEmptyItem(defaultModel = "", defaultDefect = ""): InspectionItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    machine: "",
    model: defaultModel,
    defect: defaultDefect,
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

function NewReport() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [session, setSession] = useState<ActiveSession | null>(null);

  const canManageCatalog =
    session?.role === "manager" || session?.role === "supervisor";

  const [models, setModels] = useState<string[]>(DEFAULT_MODELS);
  const [defects, setDefects] = useState<string[]>(DEFAULT_DEFECTS);
  const [showCatalogManager, setShowCatalogManager] = useState(false);

  const [newModelInput, setNewModelInput] = useState("");
  const [editingModelIndex, setEditingModelIndex] = useState<number | null>(null);
  const [editingModelValue, setEditingModelValue] = useState("");

  const [newDefectInput, setNewDefectInput] = useState("");
  const [editingDefectIndex, setEditingDefectIndex] = useState<number | null>(null);
  const [editingDefectValue, setEditingDefectValue] = useState("");

  const [reportDate, setReportDate] = useState(todayStr);
  const [shift, setShift] = useState("الوردية الأولى");
  const [area, setArea] = useState("صالة التجميع");
  const [items, setItems] = useState<InspectionItem[]>(() => [
    createEmptyItem("N80L CACB", "عيب شحن / ضعف جهد"),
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
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === 0
          ? {
              ...item,
              model: item.model || loadedModels[0] || "",
              defect: item.defect || loadedDefects[0] || "",
            }
          : item
      )
    );
  }, []);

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
    const next = [...models, clean];
    updateModels(next);
    setNewModelInput("");
    setFeedback({ type: "success", text: `تم إضافة الطراز "${clean}" بنجاح.` });
  }

  function handleSaveModelEdit(index: number) {
    if (!canManageCatalog) return;
    const clean = editingModelValue.trim();
    if (!clean) return;
    const oldModel = models[index];
    const next = models.map((m, i) => (i === index ? clean : m));
    updateModels(next);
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
    const next = models.filter((_, i) => i !== index);
    updateModels(next);
    if (editingModelIndex === index) {
      setEditingModelIndex(null);
    }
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
    const next = [...defects, clean];
    updateDefects(next);
    setNewDefectInput("");
    setFeedback({ type: "success", text: `تم إضافة العيب "${clean}" بنجاح.` });
  }

  function handleSaveDefectEdit(index: number) {
    if (!canManageCatalog) return;
    const clean = editingDefectValue.trim();
    if (!clean) return;
    const oldDefect = defects[index];
    const next = defects.map((d, i) => (i === index ? clean : d));
    updateDefects(next);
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
    const next = defects.filter((_, i) => i !== index);
    updateDefects(next);
    if (editingDefectIndex === index) {
      setEditingDefectIndex(null);
    }
    setFeedback({ type: "success", text: `تم حذف العيب "${target}".` });
  }

  function handleAddItem() {
    setItems((prev) => [
      ...prev,
      createEmptyItem(models[0] || "", defects[0] || ""),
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
        text: "من فضلك حدد تاريخ التقرير والوردية ومنطقة العمل.",
      });
      return;
    }

    const record: SavedReport = {
      id: `RPT-${Date.now()}`,
      status,
      date: reportDate,
      shift,
      area,
      createdBy: session?.name || "مستخدم",
      createdByRole: session?.role || "inspector",
      items,
      savedAt: new Date().toISOString(),
    };

    try {
      const raw = localStorage.getItem(REPORTS_KEY);
      const existing: SavedReport[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem(REPORTS_KEY, JSON.stringify([record, ...existing]));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }

    setFeedback({
      type: "success",
      text:
        status === "draft"
          ? "تم حفظ التقرير كمسودة على الجهاز بنجاح."
          : "تم تقديم وحفظ التقرير بنجاح.",
    });
  }

  const roleLabel =
    session?.role === "manager"
      ? "مدير"
      : session?.role === "supervisor"
      ? "مشرف"
      : "مفتش";

  return (
    <div className="page-content space-y-6">
      <Link to="/reports" className="text-link">
        تقارير الفحص <ArrowLeft size={16} />
      </Link>

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span /> DAILY QUALITY INSPECTION
          </div>
          <h1>تقرير فحص جديد</h1>
          <p>
            المستخدم الحالي: <strong>{session?.name || "مستخدم"}</strong> ({roleLabel})
          </p>
        </div>

        {canManageCatalog ? (
          <button
            type="button"
            className="filter-button"
            onClick={() => setShowCatalogManager((prev) => !prev)}
          >
            <Settings2 size={16} />
            {showCatalogManager ? "إخفاء إدارة الطرازات والعيوب" : "إدارة الطرازات والعيوب"}
          </button>
        ) : (
          <span className="subtle-chip inline-flex items-center gap-1.5">
            <ShieldAlert size={14} />
            وضع المفتش: إدخال الفحص فقط
          </span>
        )}
      </div>

      {feedback ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertTriangle size={18} />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {canManageCatalog && showCatalogManager ? (
        <section className="panel space-y-6">
          <div className="panel-heading">
            <h2>
              <Settings2 size={20} />
              إضافة وتعديل الطرازات والعيوب (صلاحية {roleLabel})
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* إدارة الطرازات */}
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-bold text-slate-900">
                طرازات البطاريات ({models.length})
              </h3>

              <form onSubmit={handleAddModel} className="flex gap-2">
                <input
                  type="text"
                  value={newModelInput}
                  onChange={(e) => setNewModelInput(e.target.value)}
                  placeholder="مثال: N70L MF أو N80L CACB"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button type="submit" className="primary-button">
                  <Plus size={16} />
                  إضافة
                </button>
              </form>

              <ul className="space-y-2">
                {models.map((model, index) => (
                  <li
                    key={`${model}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                  >
                    {editingModelIndex === index ? (
                      <>
                        <input
                          type="text"
                          value={editingModelValue}
                          onChange={(e) => setEditingModelValue(e.target.value)}
                          className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveModelEdit(index)}
                          className="rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingModelIndex(null)}
                          className="rounded border px-2 py-1 text-xs"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-slate-800">{model}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingModelIndex(index);
                              setEditingModelValue(model);
                            }}
                            className="text-xs font-semibold text-sky-700 hover:underline"
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteModel(index)}
                            aria-label={`حذف ${model}`}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* إدارة العيوب */}
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-bold text-slate-900">
                أنواع / أكواد العيوب ({defects.length})
              </h3>

              <form onSubmit={handleAddDefect} className="flex gap-2">
                <input
                  type="text"
                  value={newDefectInput}
                  onChange={(e) => setNewDefectInput(e.target.value)}
                  placeholder="مثال: ارتفاع حرارة الشحن"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button type="submit" className="primary-button">
                  <Plus size={16} />
                  إضافة
                </button>
              </form>

              <ul className="space-y-2">
                {defects.map((defect, index) => (
                  <li
                    key={`${defect}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                  >
                    {editingDefectIndex === index ? (
                      <>
                        <input
                          type="text"
                          value={editingDefectValue}
                          onChange={(e) => setEditingDefectValue(e.target.value)}
                          className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveDefectEdit(index)}
                          className="rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDefectIndex(null)}
                          className="rounded border px-2 py-1 text-xs"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-slate-800">{defect}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDefectIndex(index);
                              setEditingDefectValue(defect);
                            }}
                            className="text-xs font-semibold text-sky-700 hover:underline"
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDefect(index)}
                            aria-label={`حذف ${defect}`}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      <section className="panel report-form">
        <div className="panel-heading">
          <h2>
            <ClipboardList size={20} />
            بيانات التقرير
          </h2>
        </div>

        <div>
          <div className="form-grid">
            <label>
              تاريخ التقرير
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
              />
            </label>

            <label>
              الوردية
              <select value={shift} onChange={(e) => setShift(e.target.value)}>
                <option value="">اختر الوردية</option>
                <option value="الوردية الأولى">الوردية الأولى</option>
                <option value="الوردية الثانية">الوردية الثانية</option>
                <option value="الوردية الثالثة">الوردية الثالثة</option>
              </select>
            </label>

            <label>
              منطقة العمل
              <select value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">اختر منطقة العمل</option>
                {[
                  "صالة التصنيع",
                  "صالة التجميع",
                  "صالة الشحن",
                  "المخزن الجاهز",
                  "مخزن الخامات",
                  "التعبئة والتغليف",
                ].map((workArea) => (
                  <option key={workArea} value={workArea}>
                    {workArea}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-section-title">
            <h2>بنود الفحص ({items.length})</h2>
            <button className="filter-button" type="button" onClick={handleAddItem}>
              <Plus size={16} />
              إضافة بند
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={item.id} className="inspection-item space-y-3">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-slate-800">بند فحص #{idx + 1}</strong>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 size={14} />
                      حذف البند
                    </button>
                  ) : null}
                </div>

                <div className="form-grid">
                  <label>
                    الماكينة
                    <input
                      value={item.machine}
                      onChange={(e) =>
                        handleItemChange(item.id, "machine", e.target.value)
                      }
                      placeholder="اسم أو رقم الماكينة"
                    />
                  </label>

                  <label>
                    موديل البطارية
                    <select
                      value={item.model}
                      onChange={(e) =>
                        handleItemChange(item.id, "model", e.target.value)
                      }
                    >
                      <option value="">اختر طراز البطارية</option>
                      {models.map((model) => (
                        <option key={model} value={model}>
                          {model}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    نوع العيب
                    <select
                      value={item.defect}
                      onChange={(e) =>
                        handleItemChange(item.id, "defect", e.target.value)
                      }
                    >
                      <option value="">اختر نوع العيب</option>
                      {defects.map((defect) => (
                        <option key={defect} value={defect}>
                          {defect}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={item.critical}
                      onChange={(e) =>
                        handleItemChange(item.id, "critical", e.target.checked)
                      }
                    />
                    عيب حرج
                  </label>
                </div>

                <label>
                  ملاحظات الفحص
                  <textarea
                    rows={3}
                    value={item.notes}
                    onChange={(e) =>
                      handleItemChange(item.id, "notes", e.target.value)
                    }
                    placeholder="وصف الملاحظة أو تفاصيل العيب..."
                  />
                </label>

                <label>
                  تفاصيل الحجز
                  <textarea
                    rows={2}
                    value={item.holdDetails}
                    onChange={(e) =>
                      handleItemChange(item.id, "holdDetails", e.target.value)
                    }
                    placeholder="الكمية المحجوزة والإجراء المتخذ..."
                  />
                </label>

                <label className="photo-upload cursor-pointer">
                  <Camera size={22} />
                  <span>
                    {item.photoNames.length > 0
                      ? `تم اختيار ${item.photoNames.length} صورة: ${item.photoNames.join("، ")}`
                      : "إرفاق صور العيوب"}
                  </span>
                  <small>يمكن اختيار صور من الجهاز لحفظ أسمائها ضمن التقرير</small>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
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
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="filter-button"
              onClick={() => persistReport("draft")}
            >
              <Save size={17} />
              حفظ كمسودة
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => persistReport("submitted")}
            >
              <Send size={17} />
              تقديم التقرير
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
