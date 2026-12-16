import React, { useEffect, useMemo, useState } from "react";
import {
  CHLORIDE_DEPARTMENTS,
  DEPARTMENT_LIST,
  DepartmentKey,
  ShiftOption,
  UserRole,
} from "../Chlorideconfig";
import {
  claimSingleSession,
  releaseSingleSession,
  verifySingleSession,
} from "../lib/session-lock";

export interface ModelRow {
  id: string;
  model: string;
  goodQty: string;
  defectQty: string;
  problem: string;
  holdQty: string;
}

export interface SubmittedReport {
  id: string;
  createdAt: string;
  departmentKey: DepartmentKey;
  departmentLabel: string;
  shift: ShiftOption;
  equipment: string;
  inspectorName: string;
  items: ModelRow[];
}

export interface AttendanceRecord {
  id: string;
  date: string;
  inspectorName: string;
  shift: ShiftOption;
  status: string;
}

export interface QuickNote {
  id: string;
  text: string;
  urgent: boolean;
  pinned: boolean;
  createdAt: string;
}

interface ChlorideWorkspaceProps {
  role: UserRole;
  currentInspectorName: string;
  onForceLogout?: () => void;
}

const DRAFT_STORAGE_KEY = "chloride_qms_draft_v1";
const REPORTS_STORAGE_KEY = "chloride_qms_reports_v1";
const ATTENDANCE_STORAGE_KEY = "chloride_qms_attendance_v1";
const NOTES_STORAGE_KEY = "chloride_qms_notes_v1";

const createEmptyRow = (): ModelRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  model: "",
  goodQty: "",
  defectQty: "",
  problem: "",
  holdQty: "",
});

const toNum = (val: string): number => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const ChlorideWorkspace: React.FC<ChlorideWorkspaceProps> = ({
  role,
  currentInspectorName,
  onForceLogout,
}) => {
  const [activeTab, setActiveTab] = useState<"defects" | "attendance" | "notes">("defects");
  const [sessionKicked, setSessionKicked] = useState<boolean>(false);

  // حالة تسجيل التوالف
  const [dept, setDept] = useState<DepartmentKey>("manufacturing");
  const [shift, setShift] = useState<ShiftOption>("A");
  const [equipment, setEquipment] = useState<string>(
    CHLORIDE_DEPARTMENTS.manufacturing.equipmentOptions[0]
  );
  const [rows, setRows] = useState<ModelRow[]>([createEmptyRow()]);
  const [saveBanner, setSaveBanner] = useState<string>("المسودة محفوظة تلقائياً");

  // السجلات المحفوظة + فلاتر المشرف
  const [reports, setReports] = useState<SubmittedReport[]>(() => {
    try {
      const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SubmittedReport[]) : [];
    } catch {
      return [];
    }
  });
  const [filterDept, setFilterDept] = useState<"all" | DepartmentKey>("all");
  const [filterShift, setFilterShift] = useState<"all" | ShiftOption>("all");

  // تمام الحضور
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ATTENDANCE_STORAGE_KEY);
      return raw
        ? (JSON.parse(raw) as AttendanceRecord[])
        : [
            {
              id: "att-1",
              date: "2026-12-14",
              inspectorName: currentInspectorName || "مفتش الجودة",
              shift: "A",
              status: "حاضر",
            },
          ];
    } catch {
      return [];
    }
  });
  const [attInspector, setAttInspector] = useState(currentInspectorName || "");
  const [attDate, setAttDate] = useState("2026-12-14");
  const [attShift, setAttShift] = useState<ShiftOption>("A");
  const [attStatus, setAttStatus] = useState("حاضر");

  // الملاحظات السريعة
  const [notes, setNotes] = useState<QuickNote[]>(() => {
    try {
      const raw = localStorage.getItem(NOTES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as QuickNote[]) : [];
    } catch {
      return [];
    }
  });
  const [noteText, setNoteText] = useState("");
  const [noteUrgent, setNoteUrgent] = useState(false);
  const [notePinned, setNotePinned] = useState(false);

  const currentDeptConfig = CHLORIDE_DEPARTMENTS[dept];

  // تثبيت الجلسة الواحدة للمستخدم الحالي ومراقبتها ضد تسجيل الدخول من جهاز آخر
  useEffect(() => {
    const userKey = (currentInspectorName || "").trim();
    if (!userKey) return;

    let cancelled = false;
    setSessionKicked(false);

    void claimSingleSession(userKey);

    const checkSession = async () => {
      if (cancelled) return;
      const isValid = await verifySingleSession(userKey);
      if (!cancelled && !isValid) {
        setSessionKicked(true);
        if (onForceLogout) {
          onForceLogout();
        }
      }
    };

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void checkSession();
      }
    }, 5000);

    const handleFocus = () => {
      void checkSession();
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void checkSession();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [currentInspectorName, onForceLogout]);

  // استرجاع المسودة تلقائياً عند الفتح
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        dept?: DepartmentKey;
        shift?: ShiftOption;
        equipment?: string;
        rows?: ModelRow[];
      };
      if (parsed.dept && CHLORIDE_DEPARTMENTS[parsed.dept]) {
        setDept(parsed.dept);
        setEquipment(
          parsed.equipment || CHLORIDE_DEPARTMENTS[parsed.dept].equipmentOptions[0]
        );
      }
      if (parsed.shift) setShift(parsed.shift);
      if (Array.isArray(parsed.rows) && parsed.rows.length > 0) {
        setRows(parsed.rows);
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, []);

  // حفظ المسودة تلقائياً عند أي تغيير
  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ dept, shift, equipment, rows })
      );
      setSaveBanner("تم حفظ المسودة تلقائياً");
    } catch {
      setSaveBanner("تعذر حفظ المسودة محلياً");
    }
  }, [dept, shift, equipment, rows]);

  useEffect(() => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(reports));
    } catch {
      // تجاهل
    }
  }, [reports]);

  useEffect(() => {
    try {
      localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(attendance));
    } catch {
      // تجاهل
    }
  }, [attendance]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // تجاهل
    }
  }, [notes]);

  const handleSelectDept = (nextDept: DepartmentKey) => {
    setDept(nextDept);
    setEquipment(CHLORIDE_DEPARTMENTS[nextDept].equipmentOptions[0]);
    setRows([createEmptyRow()]);
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyRow()]);
  };

  const handleDuplicateLastRow = () => {
    setRows((prev) => {
      const last = prev[prev.length - 1] || createEmptyRow();
      return [
        ...prev,
        {
          ...last,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        },
      ];
    });
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const handleRowChange = (
    id: string,
    field: keyof Omit<ModelRow, "id">,
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  // إجماليات الجلسة الحالية
  const sessionTotals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        good: acc.good + toNum(r.goodQty),
        defect: acc.defect + toNum(r.defectQty),
        hold: acc.hold + toNum(r.holdQty),
      }),
      { good: 0, defect: 0, hold: 0 }
    );
  }, [rows]);

  // تنبيه إذا كانت التوالف أو الحجز أكبر من الإنتاج السليم في التجميع
  const hasAssemblyQtyWarning = useMemo(() => {
    if (dept !== "assembly") return false;
    return rows.some((r) => {
      const good = toNum(r.goodQty);
      const defect = toNum(r.defectQty);
      const hold = toNum(r.holdQty);
      return good > 0 && defect + hold > good;
    });
  }, [dept, rows]);

  const handleSaveReport = (e: React.FormEvent) => {
    e.preventDefault();
    const newReport: SubmittedReport = {
      id: `rep-${Date.now()}`,
      createdAt: new Date().toLocaleString("ar-EG"),
      departmentKey: dept,
      departmentLabel: currentDeptConfig.label,
      shift,
      equipment,
      inspectorName: currentInspectorName || "مفتش الجودة",
      items: rows,
    };
    setReports((prev) => [newReport, ...prev]);
    setRows([createEmptyRow()]);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setSaveBanner("تم حفظ التقرير بنجاح");
  };

  // تقارير مفلترة للمشرف
  const filteredReports = useMemo(() => {
    return reports.filter((rep) => {
      const matchDept = filterDept === "all" || rep.departmentKey === filterDept;
      const matchShift = filterShift === "all" || rep.shift === filterShift;
      return matchDept && matchShift;
    });
  }, [reports, filterDept, filterShift]);

  // تصدير CSV لفتح التقارير في Excel
  const handleExportCsv = () => {
    const header = [
      "التاريخ والوقت",
      "القسم",
      "الوردية",
      "الماكينة/الخط",
      "المفتش",
      "الطراز",
      "إنتاج سليم",
      "التوالف",
      "المشكلة",
      "كمية الحجز",
    ];
    const lines = [header.join(",")];

    filteredReports.forEach((rep) => {
      rep.items.forEach((item) => {
        const cols = [
          rep.createdAt,
          rep.departmentLabel,
          rep.shift,
          rep.equipment,
          rep.inspectorName,
          item.model,
          item.goodQty,
          item.defectQty,
          item.problem,
          item.holdQty,
        ].map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`);
        lines.push(cols.join(","));
      });
    });

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "chloride-quality-reports.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // تمام الحضور: المفتش يرى صفوفه فقط بدون تعديل، والمشرف يرى الكل ويضيف
  const visibleAttendance = useMemo(() => {
    if (role === "inspector") {
      return attendance.filter((a) => a.inspectorName === currentInspectorName);
    }
    return attendance;
  }, [attendance, role, currentInspectorName]);

  const handleAddAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "supervisor" || !attInspector.trim()) return;
    setAttendance((prev) => [
      {
        id: `att-${Date.now()}`,
        date: attDate,
        inspectorName: attInspector.trim(),
        shift: attShift,
        status: attStatus.trim() || "حاضر",
      },
      ...prev,
    ]);
  };

  // الملاحظات السريعة: المشرف يضيف ويثبت، والمفتش يقرأ فقط
  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notes]);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "supervisor" || !noteText.trim()) return;
    setNotes((prev) => [
      {
        id: `note-${Date.now()}`,
        text: noteText.trim(),
        urgent: noteUrgent,
        pinned: notePinned,
        createdAt: new Date().toLocaleString("ar-EG"),
      },
      ...prev,
    ]);
    setNoteText("");
    setNoteUrgent(false);
    setNotePinned(false);
  };

  const handleReclaimSession = async () => {
    const userKey = (currentInspectorName || "").trim();
    if (!userKey) return;
    await claimSingleSession(userKey);
    setSessionKicked(false);
  };

  const handleSignOutSession = async () => {
    const userKey = (currentInspectorName || "").trim();
    if (userKey) {
      await releaseSingleSession(userKey);
    }
    if (onForceLogout) {
      onForceLogout();
    }
  };

  if (sessionKicked) {
    return (
      <div
        dir="rtl"
        className="mx-auto max-w-lg space-y-4 rounded-xl border border-destructive bg-card p-6 text-center"
      >
        <h2 className="text-base font-bold text-destructive">
          تم فتح الحساب من جهاز أو متصفح آخر
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          لا يُسمح بفتح نفس الحساب في أكثر من جلسة في وقت واحد. تم إيقاف الجلسة الحالية لحماية البيانات.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleReclaimSession()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            استعادة الجلسة على هذا الجهاز
          </button>
          <button
            type="button"
            onClick={() => void handleSignOutSession()}
            className="rounded-lg border border-border bg-secondary px-4 py-2 text-xs font-semibold text-foreground"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-5">
      {/* شريط التنقل الداخلي بين الأقسام الوظيفية */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("defects")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "defects"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            تسجيل التوالف والطرازات
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("attendance")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "attendance"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            تمام الحضور {role === "inspector" ? "(عرض فقط)" : ""}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "notes"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            الملاحظات السريعة {role === "inspector" ? "(قراءة فقط)" : ""}
          </button>
        </div>

        <span className="rounded-md bg-accent px-3 py-1 text-[11px] font-medium text-accent-foreground">
          {saveBanner}
        </span>
      </div>

      {/* 1. شاشة تسجيل التوالف */}
      {activeTab === "defects" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveReport}
            className="space-y-5 rounded-xl border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  تسجيل توالف — {currentDeptConfig.label}
                </h2>
                <p className="text-xs text-muted-foreground">
                  الوردية والماكينة/الخط اختيارات — الطراز والمشكلة والكميات كتابة يدوية
                </p>
              </div>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                الدور: {role === "supervisor" ? "مشرف" : "مفتش"}
              </span>
            </div>

            {/* اختيار القسم (4 أقسام فقط) */}
            <div>
              <span className="mb-2 block text-xs font-medium text-foreground">القسم</span>
              <div className="flex flex-wrap gap-2">
                {DEPARTMENT_LIST.map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    onClick={() => handleSelectDept(item.key)}
                    className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                      dept === item.key
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* الوردية + الماكينة/الخط */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <span className="mb-2 block text-xs font-medium text-foreground">الوردية</span>
                <div className="flex gap-2">
                  {currentDeptConfig.shifts.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setShift(s)}
                      className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                        shift === s
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-foreground">
                  {currentDeptConfig.equipmentLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {currentDeptConfig.equipmentOptions.map((opt) => (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setEquipment(opt)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                        equipment === opt
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* أكثر من طراز بمشكلة مختلفة في نفس الجلسة */}
            <div className="space-y-3 rounded-xl border border-dashed border-primary bg-secondary/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-xs font-semibold text-foreground">
                  الطرازات والمشاكل في الجلسة ({rows.length})
                </strong>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDuplicateLastRow}
                    className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                  >
                    تكرار آخر طراز
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    + إضافة طراز آخر
                  </button>
                </div>
              </div>

              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="space-y-3 rounded-lg border border-border bg-card p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">
                      طراز #{index + 1}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        className="rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
                      >
                        حذف
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {currentDeptConfig.fields.includes("model") && (
                      <label className="flex flex-col gap-1 text-xs">
                        <span>الطراز</span>
                        <input
                          type="text"
                          value={row.model}
                          onChange={(e) => handleRowChange(row.id, "model", e.target.value)}
                          placeholder="اكتب الطراز يدوياً"
                          className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground"
                          required
                        />
                      </label>
                    )}

                    {currentDeptConfig.fields.includes("goodQty") && (
                      <label className="flex flex-col gap-1 text-xs">
                        <span>إنتاج سليم</span>
                        <input
                          type="number"
                          min="0"
                          value={row.goodQty}
                          onChange={(e) =>
                            handleRowChange(row.id, "goodQty", e.target.value)
                          }
                          placeholder="0"
                          className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground"
                          required
                        />
                      </label>
                    )}

                    {currentDeptConfig.fields.includes("defectQty") && (
                      <label className="flex flex-col gap-1 text-xs">
                        <span>التوالف</span>
                        <input
                          type="number"
                          min="0"
                          value={row.defectQty}
                          onChange={(e) =>
                            handleRowChange(row.id, "defectQty", e.target.value)
                          }
                          placeholder="0"
                          className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground"
                          required
                        />
                      </label>
                    )}

                    {currentDeptConfig.fields.includes("problem") && (
                      <label className="flex flex-col gap-1 text-xs">
                        <span>المشكلة</span>
                        <input
                          type="text"
                          value={row.problem}
                          onChange={(e) =>
                            handleRowChange(row.id, "problem", e.target.value)
                          }
                          placeholder="اكتب المشكلة يدوياً"
                          className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground"
                          required
                        />
                      </label>
                    )}

                    {currentDeptConfig.fields.includes("holdQty") && (
                      <label className="flex flex-col gap-1 text-xs">
                        <span>كمية الحجز</span>
                        <input
                          type="number"
                          min="0"
                          value={row.holdQty}
                          onChange={(e) =>
                            handleRowChange(row.id, "holdQty", e.target.value)
                          }
                          placeholder="0"
                          className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground"
                          required
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* تنبيه الكميات في التجميع */}
            {hasAssemblyQtyWarning && (
              <div className="rounded-lg border border-warning bg-soft-amber px-4 py-2.5 text-xs font-medium text-foreground">
                تنبيه: إجمالي التوالف والحجز في أحد طرازات التجميع أكبر من الإنتاج السليم — راجع الأرقام قبل الحفظ.
              </div>
            )}

            {/* إجماليات الجلسة وزر الحفظ */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="flex flex-wrap gap-4 text-xs">
                <span>
                  إجمالي الإنتاج السليم: <strong>{sessionTotals.good}</strong>
                </span>
                <span>
                  إجمالي التوالف: <strong>{sessionTotals.defect}</strong>
                </span>
                <span>
                  إجمالي الحجز: <strong>{sessionTotals.hold}</strong>
                </span>
              </div>

              <button
                type="submit"
                className="rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground"
              >
                حفظ سجل الجلسة
              </button>
            </div>
          </form>

          {/* سجل التقارير المحفوظة مع فلاتر وتصدير CSV */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                السجلات المحفوظة ({filteredReports.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value as "all" | DepartmentKey)}
                  className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs"
                >
                  <option value="all">كل الأقسام (4)</option>
                  {DEPARTMENT_LIST.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </select>

                <select
                  value={filterShift}
                  onChange={(e) => setFilterShift(e.target.value as "all" | ShiftOption)}
                  className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs"
                >
                  <option value="all">كل الورديات</option>
                  <option value="A">وردية A</option>
                  <option value="B">وردية B</option>
                  <option value="C">وردية C</option>
                </select>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary"
                >
                  تصدير CSV
                </button>
              </div>
            </div>

            {filteredReports.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                لا توجد سجلات محفوظة مطابقة للفلتر الحالي.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-lg border border-border bg-background p-3.5 text-xs"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-semibold text-foreground">
                      <span>
                        {rep.departmentLabel} — وردية {rep.shift} — {rep.equipment}
                      </span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {rep.inspectorName} | {rep.createdAt}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {rep.items.map((it) => (
                        <div
                          key={it.id}
                          className="flex flex-wrap gap-3 rounded bg-card px-2.5 py-1.5 text-[11px]"
                        >
                          <span>
                            <strong>الطراز:</strong> {it.model || "-"}
                          </span>
                          {it.problem && (
                            <span>
                              <strong>المشكلة:</strong> {it.problem}
                            </span>
                          )}
                          {it.goodQty && (
                            <span>
                              <strong>سليم:</strong> {it.goodQty}
                            </span>
                          )}
                          {it.defectQty && (
                            <span>
                              <strong>توالف:</strong> {it.defectQty}
                            </span>
                          )}
                          {it.holdQty && (
                            <span>
                              <strong>حجز:</strong> {it.holdQty}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. تمام الحضور */}
      {activeTab === "attendance" && (
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">تمام الحضور</h2>
            {role === "inspector" && (
              <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
                عرض فقط لبياناتك
              </span>
            )}
          </div>

          {role === "supervisor" && (
            <form onSubmit={handleAddAttendance} className="grid gap-3 sm:grid-cols-5">
              <input
                type="text"
                value={attInspector}
                onChange={(e) => setAttInspector(e.target.value)}
                placeholder="اسم المفتش"
                className="rounded-lg border border-input bg-background px-3 py-2 text-xs"
                required
              />
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-xs"
                required
              />
              <select
                value={attShift}
                onChange={(e) => setAttShift(e.target.value as ShiftOption)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-xs"
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
              <input
                type="text"
                value={attStatus}
                onChange={(e) => setAttStatus(e.target.value)}
                placeholder="الحالة"
                className="rounded-lg border border-input bg-background px-3 py-2 text-xs"
                required
              />
              <button
                type="submit"
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                إضافة تمام
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-right text-xs">
              <thead className="bg-secondary text-foreground">
                <tr>
                  <th className="px-4 py-2.5">التاريخ</th>
                  <th className="px-4 py-2.5">المفتش</th>
                  <th className="px-4 py-2.5">الوردية</th>
                  <th className="px-4 py-2.5">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {visibleAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                      لا توجد سجلات تمام معروضة.
                    </td>
                  </tr>
                ) : (
                  visibleAttendance.map((rec) => (
                    <tr key={rec.id} className="border-t border-border">
                      <td className="px-4 py-2.5">{rec.date}</td>
                      <td className="px-4 py-2.5">{rec.inspectorName}</td>
                      <td className="px-4 py-2.5">{rec.shift}</td>
                      <td className="px-4 py-2.5">{rec.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. الملاحظات السريعة */}
      {activeTab === "notes" && (
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">الملاحظات السريعة</h2>
            {role === "inspector" && (
              <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
                للقراءة فقط
              </span>
            )}
          </div>

          {role === "supervisor" && (
            <form onSubmit={handleAddNote} className="space-y-3">
              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="اكتب ملاحظة سريعة لفريق الجودة..."
                className="w-full rounded-lg border border-input bg-background p-3 text-xs"
                required
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={noteUrgent}
                      onChange={(e) => setNoteUrgent(e.target.checked)}
                    />
                    <span>ملاحظة عاجلة</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={notePinned}
                      onChange={(e) => setNotePinned(e.target.checked)}
                    />
                    <span>تثبيت في الأعلى</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                >
                  نشر الملاحظة
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {sortedNotes.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                لا توجد ملاحظات سريعة حالياً.
              </p>
            ) : (
              sortedNotes.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-lg border p-3.5 text-xs ${
                    n.urgent
                      ? "border-destructive bg-soft-red"
                      : "border-border bg-secondary"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex gap-2">
                      {n.pinned && (
                        <span className="rounded bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                          مثبتة
                        </span>
                      )}
                      {n.urgent && (
                        <span className="rounded bg-destructive px-2 py-0.5 text-[10px] font-semibold text-destructive-foreground">
                          عاجلة
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">{n.createdAt}</span>
                  </div>
                  <p className="leading-relaxed text-foreground">{n.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
