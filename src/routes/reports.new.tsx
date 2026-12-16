import { createFileRoute } from "@tanstack/react-router";
import {
  ClipboardList,
  Plus,
  Trash2,
  Camera,
  Save,
  Send,
  TrendingUp,
  AlertTriangle,
  BarChart3,
  Download,
  CalendarCheck,
  Edit3,
  Users,
  LogOut,
  Maximize2,
  X,
  Layers,
  Search,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  Lock,
  RotateCcw,
  Printer,
  History,
  Loader2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { pageMeta } from "@/lib/page-meta";
import {
  getLastSyncError,
  loadBucket,
  saveBucketOrAlert,
  subscribeStoreChanges,
} from "@/lib/qms-sync";
import {
  claimSingleSession,
  releaseSingleSession,
  verifySingleSession,
} from "@/lib/session-lock";

const CHLORIDE_LOGO_SRC = "/chloridelogo.jpg";
const QA_LOGO_SRC = "/qalogo.jpg";

const SESSION_KEYS = [
  "chloride_qms_main_session_v1",
  "chloride_qms_session_v8",
  "chloride_qms_public_session_v1",
];

const SHIFTS = ["الوردية الأولى", "الوردية الثانية", "الوردية الثالثة"] as const;
type ShiftName = (typeof SHIFTS)[number];

const SHORT_SHIFT_LABELS: Record<ShiftName, string> = {
  "الوردية الأولى": "و1",
  "الوردية الثانية": "و2",
  "الوردية الثالثة": "و3",
};

const DOUGH_SHIFTS = ["A", "B", "C"] as const;
type DoughShiftCode = (typeof DOUGH_SHIFTS)[number];

type DoughMachineNumber = "1" | "2";
type DoughModelCode = "XP" | "XWP" | "FP" | "XN" | "XWN" | "FN";

type DoughSpecEntry = {
  model: DoughModelCode;
  specCode: string;
  min: number;
  average: number;
  max: number;
};

type DoughWeightsData = {
  date: string;
  shift: DoughShiftCode;
  machine: DoughMachineNumber;
  model: DoughModelCode;
  rightWeights: (number | null)[];
  leftWeights: (number | null)[];
};

type DoughStatsResult = {
  count: number;
  average: number | null;
  max: number | null;
  min: number | null;
  stdDev: number | null;
  lcl: number | null;
  ucl: number | null;
  cpk: number | null;
  outOfSpecCount: number;
};

const DOUGH_MODELS: DoughModelCode[] = ["XP", "XWP", "FP", "XN", "XWN", "FN"];

// ربط الطرازات بجدول مواصفة أوزان بلاكات العجينة قبل الفلاش
const DOUGH_SPEC_TABLE: Record<DoughModelCode, DoughSpecEntry> = {
  XP: { model: "XP", specCode: "x1.4p", min: 154, average: 156, max: 158 },
  XWP: { model: "XWP", specCode: "xw1.4P", min: 134, average: 136, max: 138 },
  FP: { model: "FP", specCode: "F1.25P", min: 112, average: 114, max: 116 },
  XN: { model: "XN", specCode: "x1.25N", min: 127, average: 129, max: 131 },
  XWN: { model: "XWN", specCode: "xw1.25N", min: 116, average: 118, max: 120 },
  FN: { model: "FN", specCode: "F1.15N", min: 99, average: 101, max: 103 },
};

function isNumericReading(val: number | null | undefined): val is number {
  return typeof val === "number" && Number.isFinite(val);
}

function isReadingOutOfSpec(
  val: number | null | undefined,
  spec: DoughSpecEntry
): boolean {
  if (!isNumericReading(val)) return false;
  return val < spec.min || val > spec.max;
}

function computeDoughStats(
  values: (number | null | undefined)[],
  spec: DoughSpecEntry
): DoughStatsResult {
  const valid = values.filter(isNumericReading);
  const count = valid.length;
  if (count === 0) {
    return {
      count: 0,
      average: null,
      max: null,
      min: null,
      stdDev: null,
      lcl: null,
      ucl: null,
      cpk: null,
      outOfSpecCount: 0,
    };
  }

  const sum = valid.reduce((acc, v) => acc + v, 0);
  const average = sum / count;
  const max = Math.max(...valid);
  const min = Math.min(...valid);
  const outOfSpecCount = valid.filter(
    (v) => v < spec.min || v > spec.max
  ).length;

  let stdDev: number | null = null;
  let lcl: number | null = null;
  let ucl: number | null = null;
  let cpk: number | null = null;

  if (count > 1) {
    const sqDiffs = valid.reduce((acc, v) => acc + Math.pow(v - average, 2), 0);
    stdDev = Math.sqrt(sqDiffs / (count - 1));
    lcl = average - 3 * stdDev;
    ucl = average + 3 * stdDev;
    if (stdDev > 0) {
      const cpu = (spec.max - average) / (3 * stdDev);
      const cpl = (average - spec.min) / (3 * stdDev);
      cpk = Math.min(cpu, cpl);
    } else {
      cpk = average >= spec.min && average <= spec.max ? 9.99 : -9.99;
    }
  } else {
    lcl = average;
    ucl = average;
  }

  return { count, average, max, min, stdDev, lcl, ucl, cpk, outOfSpecCount };
}

function formatDoughNumber(val: number | null, decimals = 2): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return Number.isInteger(val) ? String(val) : val.toFixed(decimals);
}

function createDefaultDoughWeights(
  dateStr: string,
  shift: DoughShiftCode = "A"
): DoughWeightsData {
  return {
    date: dateStr,
    shift,
    machine: "1",
    model: "XP",
    rightWeights: Array<number | null>(20).fill(null),
    leftWeights: Array<number | null>(20).fill(null),
  };
}

function printDoughSectionOnly(targetElement: HTMLElement | null) {
  if (!targetElement || typeof window === "undefined") return;
  const printWindow = window.open("", "_blank", "width=960,height=720");
  if (!printWindow) {
    window.print();
    return;
  }

  const clone = targetElement.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".dough-no-print").forEach((el) => el.remove());

  printWindow.document.open();
  printWindow.document.write(`
    <!doctype html>
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <title>تقرير أوزان العجينة و Cpk</title>
        <style>
          body {
            font-family: Tahoma, Arial, sans-serif;
            background: #ffffff;
            color: #0f172a;
            margin: 16px;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @media print {
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        ${clone.outerHTML}
        <script>
          window.onload = function () {
            setTimeout(function () {
              window.print();
            }, 250);
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}

function SingleSideCpkChart({
  sideTitle,
  prefix,
  values,
  spec,
  stats,
}: {
  sideTitle: string;
  prefix: "R" | "L";
  values: (number | null)[];
  spec: DoughSpecEntry;
  stats: DoughStatsResult;
}) {
  const points = useMemo(() => {
    const pts: { label: string; value: number; out: boolean }[] = [];
    values.forEach((v, idx) => {
      if (isNumericReading(v)) {
        pts.push({
          label: `${prefix}${idx + 1}`,
          value: v,
          out: isReadingOutOfSpec(v, spec),
        });
      }
    });
    return pts;
  }, [values, prefix, spec]);

  const svgW = 540;
  const svgH = 220;
  const padL = 44;
  const padR = 18;
  const padT = 20;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const extraLines = [
    spec.min,
    spec.max,
    spec.average,
    ...(stats.lcl !== null ? [stats.lcl] : []),
    ...(stats.ucl !== null ? [stats.ucl] : []),
    ...points.map((p) => p.value),
  ];
  const minY = Math.min(...extraLines) - 2;
  const maxY = Math.max(...extraLines) + 2;

  const getY = (val: number) =>
    padT + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;
  const getX = (i: number, total: number) =>
    total <= 1 ? padL + plotW / 2 : padL + (i / (total - 1)) * plotW;

  const cpkBadge =
    stats.cpk === null
      ? "غير كافٍ"
      : stats.cpk >= 1.33
      ? "ممتاز (≥ 1.33)"
      : stats.cpk >= 1.0
      ? "مقبول (1.00 - 1.33)"
      : "يحتاج ضبط (< 1.00)";

  return (
    <div
      style={{
        flex: "1 1 340px",
        minWidth: 0,
        border: "1px solid #cbd5e1",
        borderRadius: 12,
        padding: 12,
        background: "#ffffff",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 6,
          marginBottom: 8,
        }}
      >
        <strong style={{ fontSize: 13, color: "#1b225c" }}>{sideTitle}</strong>
        <span
          style={{
            padding: "3px 9px",
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 800,
            background: "#eef2ff",
            color: "#1b225c",
            border: "1px solid #c7d2fe",
          }}
        >
          Cpk: {formatDoughNumber(stats.cpk, 2)} — {cpkBadge}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          fontSize: 11,
          color: "#334155",
          marginBottom: 8,
        }}
      >
        <span>
          <strong>LCL:</strong> {formatDoughNumber(stats.lcl, 2)}
        </span>
        <span>
          <strong>UCL:</strong> {formatDoughNumber(stats.ucl, 2)}
        </span>
        <span>
          <strong>LSL:</strong> {spec.min}
        </span>
        <span>
          <strong>USL:</strong> {spec.max}
        </span>
        <span>
          <strong>Std Dev:</strong> {formatDoughNumber(stats.stdDev, 2)}
        </span>
      </div>

      {points.length === 0 ? (
        <div
          style={{
            padding: 14,
            borderRadius: 8,
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            textAlign: "center",
            fontSize: 12,
            color: "#64748b",
          }}
        >
          لا توجد قراءات مسجلة في هذا الجانب.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            dir="ltr"
            style={{ width: "100%", minWidth: 380, height: "auto", display: "block" }}
          >
            {/* USL & LSL */}
            <line
              x1={padL}
              y1={getY(spec.max)}
              x2={svgW - padR}
              y2={getY(spec.max)}
              stroke="#dc2626"
              strokeDasharray="5 4"
              strokeWidth={1.4}
            />
            <text x={padL + 3} y={getY(spec.max) - 3} fill="#dc2626" fontSize={9} fontWeight="bold">
              USL ({spec.max})
            </text>

            <line
              x1={padL}
              y1={getY(spec.min)}
              x2={svgW - padR}
              y2={getY(spec.min)}
              stroke="#dc2626"
              strokeDasharray="5 4"
              strokeWidth={1.4}
            />
            <text x={padL + 3} y={getY(spec.min) + 10} fill="#dc2626" fontSize={9} fontWeight="bold">
              LSL ({spec.min})
            </text>

            {/* UCL & LCL */}
            {stats.ucl !== null ? (
              <>
                <line
                  x1={padL}
                  y1={getY(stats.ucl)}
                  x2={svgW - padR}
                  y2={getY(stats.ucl)}
                  stroke="#7c3aed"
                  strokeDasharray="2 3"
                  strokeWidth={1.2}
                />
                <text
                  x={svgW - padR - 58}
                  y={getY(stats.ucl) - 3}
                  fill="#7c3aed"
                  fontSize={9}
                  fontWeight="bold"
                >
                  UCL ({formatDoughNumber(stats.ucl, 1)})
                </text>
              </>
            ) : null}

            {stats.lcl !== null ? (
              <>
                <line
                  x1={padL}
                  y1={getY(stats.lcl)}
                  x2={svgW - padR}
                  y2={getY(stats.lcl)}
                  stroke="#7c3aed"
                  strokeDasharray="2 3"
                  strokeWidth={1.2}
                />
                <text
                  x={svgW - padR - 58}
                  y={getY(stats.lcl) + 10}
                  fill="#7c3aed"
                  fontSize={9}
                  fontWeight="bold"
                >
                  LCL ({formatDoughNumber(stats.lcl, 1)})
                </text>
              </>
            ) : null}

            {/* Target Average */}
            <line
              x1={padL}
              y1={getY(spec.average)}
              x2={svgW - padR}
              y2={getY(spec.average)}
              stroke="#16a34a"
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
            <text x={padL + 3} y={getY(spec.average) - 3} fill="#16a34a" fontSize={9} fontWeight="bold">
              Avg ({spec.average})
            </text>

            <polyline
              fill="none"
              stroke="#1b225c"
              strokeWidth={1.9}
              points={points
                .map((p, idx) => `${getX(idx, points.length)},${getY(p.value)}`)
                .join(" ")}
            />

            {points.map((p, idx) => {
              const cx = getX(idx, points.length);
              const cy = getY(p.value);
              return (
                <g key={`${p.label}-${idx}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={3.6}
                    fill={p.out ? "#dc2626" : "#0284c7"}
                    stroke="#ffffff"
                    strokeWidth={1.2}
                  />
                  {(points.length <= 20 || idx % 2 === 0) && (
                    <text x={cx} y={svgH - 8} textAnchor="middle" fontSize={8.5} fill="#64748b">
                      {p.label}
                    </text>
                  )}
                </g>
              );
            })}

            <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#94a3b8" strokeWidth={1} />
            <line x1={padL} y1={padT + plotH} x2={svgW - padR} y2={padT + plotH} stroke="#94a3b8" strokeWidth={1} />
          </svg>
        </div>
      )}
    </div>
  );
}

function DoughWeightsManagerSupervisorView({
  dough,
}: {
  dough: DoughWeightsData;
}) {
  const printableRef = useRef<HTMLDivElement | null>(null);
  const spec = DOUGH_SPEC_TABLE[dough.model] || DOUGH_SPEC_TABLE.XP;
  const rightStats = useMemo(
    () => computeDoughStats(dough.rightWeights, spec),
    [dough.rightWeights, spec]
  );
  const leftStats = useMemo(
    () => computeDoughStats(dough.leftWeights, spec),
    [dough.leftWeights, spec]
  );
  const overallStats = useMemo(
    () => computeDoughStats([...dough.rightWeights, ...dough.leftWeights], spec),
    [dough.rightWeights, dough.leftWeights, spec]
  );

  return (
    <div
      ref={printableRef}
      style={{
        marginTop: 16,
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
          marginBottom: 12,
          paddingBottom: 8,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div>
          <strong style={{ fontSize: 15, color: "#1b225c" }}>
            أوزان العجينة — عرض المدير والمشرف
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 12, fontWeight: 700, marginTop: 4 }}>
            <span>الطراز: {dough.model} ({spec.specCode})</span>
            <span>| التاريخ: {dough.date || "—"}</span>
            <span>| الوردية: {dough.shift}</span>
            <span>| الماكينة: {dough.machine === "1" ? "ماكينة 1" : "ماكينة 2"}</span>
            <span>| المواصفة: [{spec.min} – {spec.max}] (Avg {spec.average})</span>
          </div>
        </div>

        <button
          type="button"
          className="dough-no-print no-print"
          style={primaryBtnStyle}
          onClick={() => printDoughSectionOnly(printableRef.current)}
        >
          <Printer size={14} />
          <span>طباعة / حفظ PDF</span>
        </button>
      </div>

      {/* الجانب الأيمن */}
      <div style={{ marginBottom: 12, background: "#ffffff", borderRadius: 10, padding: 10, border: "1px solid #e2e8f0" }}>
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
          الجانب الأيمن (20 عمود)
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(46px, 1fr))", gap: 6 }}>
          {dough.rightWeights.map((val, idx) => {
            const out = isReadingOutOfSpec(val, spec);
            return (
              <div
                key={`mgr-r-${idx}`}
                style={{
                  borderRadius: 8,
                  padding: "6px 4px",
                  textAlign: "center",
                  fontSize: 12,
                  fontWeight: 800,
                  background: out ? "#fee2e2" : "#f8fafc",
                  color: out ? "#991b1b" : "#0f172a",
                  border: out ? "1px solid #ef4444" : "1px solid #cbd5e1",
                }}
              >
                <div style={{ fontSize: 9, color: "#64748b" }}>{idx + 1}</div>
                <div>{isNumericReading(val) ? val : "—"}</div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 8, fontSize: 12, display: "flex", flexWrap: "wrap", gap: 14 }}>
          <span>الأفريدج: <strong>{formatDoughNumber(rightStats.average, 2)}</strong></span>
          <span>أعلى قراءة: <strong>{formatDoughNumber(rightStats.max, 2)}</strong></span>
          <span>أقل قراءة: <strong>{formatDoughNumber(rightStats.min, 2)}</strong></span>
          <span>LCL: <strong>{formatDoughNumber(rightStats.lcl, 2)}</strong></span>
          <span>UCL: <strong>{formatDoughNumber(rightStats.ucl, 2)}</strong></span>
        </div>
      </div>

      {/* الجانب الأيسر */}
      <div style={{ marginBottom: 12, background: "#ffffff", borderRadius: 10, padding: 10, border: "1px solid #e2e8f0" }}>
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
          الجانب الأيسر (20 عمود)
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(46px, 1fr))", gap: 6 }}>
          {dough.leftWeights.map((val, idx) => {
            const out = isReadingOutOfSpec(val, spec);
            return (
              <div
                key={`mgr-l-${idx}`}
                style={{
                  borderRadius: 8,
                  padding: "6px 4px",
                  textAlign: "center",
                  fontSize: 12,
                  fontWeight: 800,
                  background: out ? "#fee2e2" : "#f8fafc",
                  color: out ? "#991b1b" : "#0f172a",
                  border: out ? "1px solid #ef4444" : "1px solid #cbd5e1",
                }}
              >
                <div style={{ fontSize: 9, color: "#64748b" }}>{idx + 1}</div>
                <div>{isNumericReading(val) ? val : "—"}</div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 8, fontSize: 12, display: "flex", flexWrap: "wrap", gap: 14 }}>
          <span>الأفريدج: <strong>{formatDoughNumber(leftStats.average, 2)}</strong></span>
          <span>أعلى قراءة: <strong>{formatDoughNumber(leftStats.max, 2)}</strong></span>
          <span>أقل قراءة: <strong>{formatDoughNumber(leftStats.min, 2)}</strong></span>
          <span>LCL: <strong>{formatDoughNumber(leftStats.lcl, 2)}</strong></span>
          <span>UCL: <strong>{formatDoughNumber(leftStats.ucl, 2)}</strong></span>
        </div>
      </div>

      {/* الملخص الإجمالي أسفل الجدول */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          padding: 10,
          borderRadius: 10,
          background: "#eff6ff",
          border: "1px solid #bfdbfe",
          fontSize: 13,
          marginBottom: 12,
        }}
      >
        <span>
          الأفريدج (Average): <strong>{formatDoughNumber(overallStats.average, 2)}</strong>
        </span>
        <span>
          | أعلى قراءة: <strong>{formatDoughNumber(overallStats.max, 2)}</strong>
        </span>
        <span>
          | أقل قراءة: <strong>{formatDoughNumber(overallStats.min, 2)}</strong>
        </span>
        <span>
          | LCL: <strong>{formatDoughNumber(overallStats.lcl, 2)}</strong>
        </span>
        <span>
          | UCL: <strong>{formatDoughNumber(overallStats.ucl, 2)}</strong>
        </span>
      </div>

      {/* رسمة Cpk للجانب الأيمن ورسمة Cpk للجانب الأيسر */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <SingleSideCpkChart
          sideTitle="رسمة Cpk — الجانب الأيمن"
          prefix="R"
          values={dough.rightWeights}
          spec={spec}
          stats={rightStats}
        />
        <SingleSideCpkChart
          sideTitle="رسمة Cpk — الجانب الأيسر"
          prefix="L"
          values={dough.leftWeights}
          spec={spec}
          stats={leftStats}
        />
      </div>
    </div>
  );
}

function DoughWeightsInspectorBlock({
  dough,
  onChangeDough,
}: {
  dough: DoughWeightsData;
  onChangeDough: (next: DoughWeightsData) => void;
}) {
  const spec = DOUGH_SPEC_TABLE[dough.model] || DOUGH_SPEC_TABLE.XP;
  const rightStats = useMemo(
    () => computeDoughStats(dough.rightWeights, spec),
    [dough.rightWeights, spec]
  );
  const leftStats = useMemo(
    () => computeDoughStats(dough.leftWeights, spec),
    [dough.leftWeights, spec]
  );
  const overallStats = useMemo(
    () => computeDoughStats([...dough.rightWeights, ...dough.leftWeights], spec),
    [dough.rightWeights, dough.leftWeights, spec]
  );

  function updateWeight(side: "right" | "left", idx: number, raw: string) {
    const parsed =
      raw.trim() === ""
        ? null
        : Number.isFinite(Number(raw))
        ? Number(raw)
        : null;
    if (side === "right") {
      const nextRight = [...dough.rightWeights];
      nextRight[idx] = parsed;
      onChangeDough({ ...dough, rightWeights: nextRight });
    } else {
      const nextLeft = [...dough.leftWeights];
      nextLeft[idx] = parsed;
      onChangeDough({ ...dough, leftWeights: nextLeft });
    }
  }

  return (
    <div
      style={{
        marginTop: 18,
        border: "1px solid #cbd5e1",
        borderRadius: 14,
        padding: 16,
        background: "#ffffff",
      }}
    >
      <div style={{ marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid #f1f5f9" }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#1b225c" }}>
          أوزان العجينة
        </h3>
        <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>
          تسجيل أوزان بلاكات العجينة قبل الفلاش (20 عمود للجانب الأيمن + 20 عمود للجانب الأيسر)
        </div>
      </div>

      {/* التاريخ والوردية والماكينة والطراز لقسم أوزان العجينة */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 14 }}>
        <label style={fieldBoxStyle}>
          <span>التاريخ (أوزان العجينة)</span>
          <input
            type="date"
            value={dough.date}
            onChange={(e) => onChangeDough({ ...dough, date: e.target.value })}
            style={inputControlStyle}
          />
        </label>

        <label style={fieldBoxStyle}>
          <span>الوردية (أوزان العجينة)</span>
          <select
            value={dough.shift}
            onChange={(e) =>
              onChangeDough({ ...dough, shift: e.target.value as DoughShiftCode })
            }
            style={inputControlStyle}
          >
            {DOUGH_SHIFTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label style={fieldBoxStyle}>
          <span>الماكينة</span>
          <select
            value={dough.machine}
            onChange={(e) =>
              onChangeDough({
                ...dough,
                machine: e.target.value as DoughMachineNumber,
              })
            }
            style={inputControlStyle}
          >
            <option value="1">ماكينة 1</option>
            <option value="2">ماكينة 2</option>
          </select>
        </label>

        <label style={fieldBoxStyle}>
          <span>الطراز</span>
          <select
            value={dough.model}
            onChange={(e) =>
              onChangeDough({
                ...dough,
                model: e.target.value as DoughModelCode,
              })
            }
            style={inputControlStyle}
          >
            {DOUGH_MODELS.map((m) => (
              <option key={m} value={m}>
                {m} ({DOUGH_SPEC_TABLE[m].specCode})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* ملحوظة مرجعية بمواصفة الطراز المختار */}
      <div
        style={{
          marginBottom: 16,
          padding: "10px 14px",
          borderRadius: 10,
          background: "#fffbeb",
          border: "1px solid #fde68a",
          fontSize: 12,
          color: "#78350f",
          fontWeight: 700,
        }}
      >
        ملحوظة مواصفة أوزان بلاكات العجينة قبل الفلاش — الطراز{" "}
        <strong>{dough.model}</strong> ({spec.specCode}): الحد الأدنى{" "}
        <strong>{spec.min}</strong> | الأفريدج المرجعي{" "}
        <strong>{spec.average}</strong> | الحد الأعلى{" "}
        <strong>{spec.max}</strong> — أي وزن أعلى أو أقل من المواصفة يتلوّن بالأحمر.
      </div>

      {/* 20 عمود للجانب الأيمن */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: "#0f172a" }}>
          الجانب الأيمن (20 عمود)
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(56px, 1fr))",
            gap: 8,
          }}
        >
          {dough.rightWeights.map((val, idx) => {
            const out = isReadingOutOfSpec(val, spec);
            return (
              <div key={`right-w-${idx}`} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 10, textAlign: "center", color: "#64748b", fontWeight: 700 }}>
                  {idx + 1}
                </span>
                <input
                  type="number"
                  step="any"
                  value={val === null ? "" : val}
                  onChange={(e) => updateWeight("right", idx, e.target.value)}
                  style={{
                    ...inputControlStyle,
                    padding: "7px 4px",
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: 800,
                    background: out ? "#fee2e2" : "#ffffff",
                    color: out ? "#991b1b" : "#0f172a",
                    borderColor: out ? "#ef4444" : "#cbd5e1",
                  }}
                />
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: "#334155", display: "flex", flexWrap: "wrap", gap: 14 }}>
          <span>أفريدج الأيمن: <strong>{formatDoughNumber(rightStats.average, 2)}</strong></span>
          <span>أعلى قراءة أيمن: <strong>{formatDoughNumber(rightStats.max, 2)}</strong></span>
          <span>أقل قراءة أيمن: <strong>{formatDoughNumber(rightStats.min, 2)}</strong></span>
        </div>
      </div>

      {/* 20 عمود للجانب الأيسر */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: "#0f172a" }}>
          الجانب الأيسر (20 عمود)
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(56px, 1fr))",
            gap: 8,
          }}
        >
          {dough.leftWeights.map((val, idx) => {
            const out = isReadingOutOfSpec(val, spec);
            return (
              <div key={`left-w-${idx}`} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 10, textAlign: "center", color: "#64748b", fontWeight: 700 }}>
                  {idx + 1}
                </span>
                <input
                  type="number"
                  step="any"
                  value={val === null ? "" : val}
                  onChange={(e) => updateWeight("left", idx, e.target.value)}
                  style={{
                    ...inputControlStyle,
                    padding: "7px 4px",
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: 800,
                    background: out ? "#fee2e2" : "#ffffff",
                    color: out ? "#991b1b" : "#0f172a",
                    borderColor: out ? "#ef4444" : "#cbd5e1",
                  }}
                />
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: "#334155", display: "flex", flexWrap: "wrap", gap: 14 }}>
          <span>أفريدج الأيسر: <strong>{formatDoughNumber(leftStats.average, 2)}</strong></span>
          <span>أعلى قراءة أيسر: <strong>{formatDoughNumber(leftStats.max, 2)}</strong></span>
          <span>أقل قراءة أيسر: <strong>{formatDoughNumber(leftStats.min, 2)}</strong></span>
        </div>
      </div>

      {/* الحسابات التلقائية أسفل الجدول: الأفريدج وأعلى قراءة وأقل قراءة */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #1b225c" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            الأفريدج (Average)
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#1b225c", marginTop: 4 }}>
            {formatDoughNumber(overallStats.average, 2)}
          </div>
        </div>

        <div style={{ ...kpiCardStyle, borderRight: "4px solid #0284c7" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            أعلى قراءة
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            {formatDoughNumber(overallStats.max, 2)}
          </div>
        </div>

        <div style={{ ...kpiCardStyle, borderRight: "4px solid #16a34a" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            أقل قراءة
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#15803d", marginTop: 4 }}>
            {formatDoughNumber(overallStats.min, 2)}
          </div>
        </div>
      </div>
    </div>
  );
}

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

type WeekDayEntry = {
  weekDay: WeekDayName;
  dateIso: string;
  shortDate: string;
};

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

type HallFilterValue = "all" | HallName;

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
  { sap: "1318", username: "mohamed.shenawy", email: "mohamed.shenawy.1318@chloride-qms.local", name: "محمد سعيد الشناوي", title: "مفتش الجودة", role: "inspector" },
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
  doughWeights?: DoughWeightsData;
  savedAt: string;
  updatedAt?: string;
};

type WeeklyAttendanceGrid = Record<string, CellStatus>;

type AuditEntry = {
  id: string;
  action: "إضافة تقرير" | "تعديل تقرير" | "حذف تقرير" | "تحديث تمام";
  actor: string;
  details: string;
  timestamp: string;
};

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
  marginBottom: 16,
  boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
  boxSizing: "border-box",
};

const kpiCardStyle: CSSProperties = {
  flex: "1 1 170px",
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
  border: "1px solid #1b225c",
  background: "#1b225c",
  color: "#ffffff",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

function BrandHeaderBar({
  user,
  isManager,
  isSupervisor,
  onLogout,
}: {
  user: ActiveUser;
  isManager: boolean;
  isSupervisor: boolean;
  onLogout: () => void;
}) {
  const [chlorideOk, setChlorideOk] = useState(true);
  const [qaOk, setQaOk] = useState(true);

  return (
    <section
      style={{
        ...cardStyle,
        background: "linear-gradient(135deg, #0b1338 0%, #16235c 100%)",
        color: "#ffffff",
        borderColor: "#1b225c",
        padding: 0,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          height: 5,
          width: "100%",
          background:
            "linear-gradient(90deg, #1b225c 0%, #0284c7 50%, #16a34a 100%)",
        }}
      />

      <div
        style={{
          padding: "16px 18px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "#ffffff",
              padding: "6px 12px",
              borderRadius: 12,
              boxShadow: "0 4px 12px rgba(0,0,0,0.18)",
            }}
          >
            {chlorideOk ? (
              <img
                src={CHLORIDE_LOGO_SRC}
                alt="CHLORIDE"
                onError={() => setChlorideOk(false)}
                style={{
                  height: 32,
                  width: "auto",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            ) : (
              <span
                style={{
                  fontWeight: 900,
                  fontSize: 13,
                  color: "#1b225c",
                  letterSpacing: 0.5,
                }}
              >
                CHLORIDE
              </span>
            )}

            <span style={{ width: 1, height: 24, background: "#cbd5e1" }} />

            {qaOk ? (
              <img
                src={QA_LOGO_SRC}
                alt="QA"
                onError={() => setQaOk(false)}
                style={{
                  height: 32,
                  width: "auto",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            ) : (
              <span
                style={{
                  fontWeight: 900,
                  fontSize: 13,
                  color: "#16a34a",
                }}
              >
                QA
              </span>
            )}
          </div>

          <div>
            <div style={{ fontSize: 17, fontWeight: 800 }}>
              {buildWelcomeMessage(user)}
            </div>
            <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 4 }}>
              {isManager
                ? "صلاحية المدير: عرض ومتابعة تقارير الصالات والداشبورد"
                : isSupervisor
                ? "صلاحية المشرف: متابعة الصالات، إدارة التمام، وإضافة/تعديل التقارير"
                : "صلاحية المفتش: متابعة تمامك الشهري وتسجيل تقارير الفحص والتوالف الخاصة بك"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="no-print"
          style={{
            ...secondaryBtnStyle,
            background: "rgba(255, 255, 255, 0.1)",
            color: "#ffffff",
            borderColor: "rgba(255, 255, 255, 0.25)",
          }}
        >
          <LogOut size={15} />
          <span>خروج</span>
        </button>
      </div>
    </section>
  );
}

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
      const nameTrimmed = String(candidate.name || "").trim();
      const matched = ALL_PROFILES.find(
        (p) =>
          (emailLower && p.email.toLowerCase() === emailLower) ||
          (usernameLower && p.username.toLowerCase() === usernameLower) ||
          (nameTrimmed && p.name.trim() === nameTrimmed)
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
    // تجاهل أخطاء قراءة الجلسة
  }

  return fallback;
}

function clearLocalSessionStorage() {
  try {
    SESSION_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // تجاهل
  }
}

async function handleLogoutToLogin(username?: string) {
  if (username) {
    try {
      await releaseSingleSession(username);
    } catch {
      // تجاهل أخطاء الشبكة عند الخروج
    }
  }
  clearLocalSessionStorage();
  if (typeof window !== "undefined") {
    window.location.replace("/");
  }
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

function parseIsoDateLocal(dateIso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function toIsoDateLocal(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftIsoDateDays(dateIso: string, deltaDays: number): string {
  const dt = parseIsoDateLocal(dateIso);
  dt.setDate(dt.getDate() + deltaDays);
  return toIsoDateLocal(dt);
}

function getArabicWeekDay(dateObj: Date): WeekDayName {
  const dayIdx = dateObj.getDay();
  const map: Record<number, WeekDayName> = {
    6: "السبت",
    0: "الأحد",
    1: "الإثنين",
    2: "الثلاثاء",
    3: "الأربعاء",
    4: "الخميس",
    5: "الجمعة",
  };
  return map[dayIdx] ?? "السبت";
}

function getWeekDaysForDate(anchorIso: string): WeekDayEntry[] {
  const anchor = parseIsoDateLocal(anchorIso);
  const offsetFromSaturday = (anchor.getDay() + 1) % 7;
  const saturday = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - offsetFromSaturday
  );

  return WEEK_DAYS.map((weekDay, idx) => {
    const dt = new Date(
      saturday.getFullYear(),
      saturday.getMonth(),
      saturday.getDate() + idx
    );
    const dd = String(dt.getDate()).padStart(2, "0");
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    return {
      weekDay,
      dateIso: toIsoDateLocal(dt),
      shortDate: `${dd}/${mm}`,
    };
  });
}

function datedCellKey(
  username: string,
  dateIso: string,
  shift: ShiftName
): string {
  return `${username}__DATE__${dateIso}__${shift}`;
}

function getMonthDays(monthStr: string): Array<{
  dateIso: string;
  dayNumber: number;
  weekDay: WeekDayName;
}> {
  const parts = monthStr.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!year || !month || month < 1 || month > 12) return [];
  const daysInMonth = new Date(year, month, 0).getDate();
  const result: Array<{
    dateIso: string;
    dayNumber: number;
    weekDay: WeekDayName;
  }> = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(year, month - 1, d);
    const mm = String(month).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    result.push({
      dateIso: `${year}-${mm}-${dd}`,
      dayNumber: d,
      weekDay: getArabicWeekDay(dt),
    });
  }
  return result;
}

function readInspectorShiftStatus(
  grid: WeeklyAttendanceGrid,
  username: string,
  dateIso: string,
  shift: ShiftName
): CellStatus {
  return grid[datedCellKey(username, dateIso, shift)] || "";
}

function computeInspectorWeekSummary(
  insp: TeamProfile,
  grid: WeeklyAttendanceGrid,
  weekDays: WeekDayEntry[]
) {
  let presentShifts = 0;
  let absentShifts = 0;
  let leaveShifts = 0;
  let doubleDays = 0;

  weekDays.forEach((d) => {
    let presentInDay = 0;
    SHIFTS.forEach((shift) => {
      const val = readInspectorShiftStatus(
        grid,
        insp.username,
        d.dateIso,
        shift
      );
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

function computeInspectorMonthSummary(
  insp: TeamProfile,
  grid: WeeklyAttendanceGrid,
  monthStr: string
) {
  const days = getMonthDays(monthStr);
  let presentShifts = 0;
  let absentShifts = 0;
  let leaveShifts = 0;
  let doubleDays = 0;

  days.forEach((d) => {
    let presentInDay = 0;
    SHIFTS.forEach((shift) => {
      const val = readInspectorShiftStatus(
        grid,
        insp.username,
        d.dateIso,
        shift
      );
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

function exportAttendanceSheet(
  grid: WeeklyAttendanceGrid,
  weekDays: WeekDayEntry[]
) {
  const headers: string[] = ["اسم المفتش", "الوظيفة"];
  weekDays.forEach((d) => {
    SHIFTS.forEach((shift) => {
      headers.push(`${d.weekDay} (${d.dateIso}) - ${shift}`);
    });
  });
  headers.push("إجمالي الحضور", "إجمالي الغياب", "إجمالي الإجازات", "أيام مطبّق");

  const escapeCsv = (val: string | number) =>
    `"${String(val ?? "").replace(/"/g, '""')}"`;

  const rows = INSPECTOR_DIRECTORY.map((insp) => {
    const sum = computeInspectorWeekSummary(insp, grid, weekDays);
    const cols: Array<string | number> = [insp.name, insp.title];
    weekDays.forEach((d) => {
      SHIFTS.forEach((shift) => {
        cols.push(
          readInspectorShiftStatus(
            grid,
            insp.username,
            d.dateIso,
            shift
          ) || "—"
        );
      });
    });
    cols.push(sum.presentShifts, sum.absentShifts, sum.leaveShifts, sum.doubleDays);
    return cols.map(escapeCsv).join(",");
  });

  const bom = "\uFEFF";
  const blob = new Blob([bom + [headers.map(escapeCsv).join(","), ...rows].join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `tamam-inspectors-${weekDays[0]?.dateIso || "week"}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getAttendanceBadgeStyle(status: CellStatus): CSSProperties {
  if (status === "حاضر") {
    return {
      background: "#dcfce7",
      color: "#166534",
      border: "1px solid #86efac",
      fontWeight: 800,
    };
  }
  if (status === "غياب") {
    return {
      background: "#fee2e2",
      color: "#991b1b",
      border: "1px solid #fca5a5",
      fontWeight: 800,
    };
  }
  if (status === "إجازة") {
    return {
      background: "#dbeafe",
      color: "#1e40af",
      border: "1px solid #93c5fd",
      fontWeight: 800,
    };
  }
  return {
    background: "#f8fafc",
    color: "#64748b",
    border: "1px solid #e2e8f0",
    fontWeight: 600,
  };
}

function InspectorMonthlyAttendanceCard({
  user,
  grid,
}: {
  user: ActiveUser;
  grid: WeeklyAttendanceGrid;
}) {
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );

  const matchedProfile =
    INSPECTOR_DIRECTORY.find(
      (p) =>
        p.username.toLowerCase() === user.username.trim().toLowerCase() ||
        p.name.trim() === user.name.trim()
    ) || null;

  const targetUsername = matchedProfile?.username || user.username;
  const days = getMonthDays(selectedMonth);

  let presentShifts = 0;
  let absentShifts = 0;
  let leaveShifts = 0;
  let doubleDays = 0;

  const dayRows = days.map((d) => {
    const shiftStatuses = SHIFTS.map((shift) => ({
      shift,
      shortLabel: SHORT_SHIFT_LABELS[shift],
      status: readInspectorShiftStatus(
        grid,
        targetUsername,
        d.dateIso,
        shift
      ),
    }));

    let presentToday = 0;
    shiftStatuses.forEach((s) => {
      if (s.status === "حاضر") {
        presentShifts += 1;
        presentToday += 1;
      } else if (s.status === "غياب") {
        absentShifts += 1;
      } else if (s.status === "إجازة") {
        leaveShifts += 1;
      }
    });

    const isDouble = presentToday >= 2;
    if (isDouble) doubleDays += 1;

    return {
      ...d,
      shiftStatuses,
      isDouble,
    };
  });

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
          <CalendarCheck size={20} color="#0284c7" />
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
              جدول حضوري الشهري — {user.name}
            </h2>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
              يسجله المشرف — عرض تمامك الشهري فقط بدون صلاحية تعديل أو الاطلاع على غيرك
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "5px 10px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 800,
              background: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
            }}
          >
            <Lock size={12} />
            <span>عرض فقط</span>
          </span>

          <input
            type="month"
            aria-label="اختر الشهر"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{
              ...inputControlStyle,
              width: "auto",
              padding: "7px 10px",
              fontSize: 12,
              fontWeight: 700,
            }}
          />
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #16a34a" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي الحضور (ورديات)
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#15803d", marginTop: 4 }}>
            {presentShifts}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #dc2626" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي الغياب (ورديات)
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#dc2626", marginTop: 4 }}>
            {absentShifts}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #2563eb" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي الإجازات (ورديات)
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#1e40af", marginTop: 4 }}>
            {leaveShifts}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #0284c7" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            أيام مطبّق خلال الشهر
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            {doubleDays}
          </div>
        </div>
      </div>

      {dayRows.length === 0 ? (
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            textAlign: "center",
            fontSize: 13,
            color: "#64748b",
          }}
        >
          اختر شهراً صحيحاً لعرض جدول حضورك.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
            gap: 10,
          }}
        >
          {dayRows.map((row) => (
            <div
              key={row.dateIso}
              style={{
                border: row.isDouble
                  ? "1px solid #86efac"
                  : "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 10,
                background: row.isDouble ? "#f0fdf4" : "#f8fafc",
                fontSize: 12,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <div>
                  <strong>يوم {row.dayNumber}</strong>
                  <span style={{ color: "#64748b", marginRight: 6 }}>
                    ({row.weekDay})
                  </span>
                </div>
                {row.isDouble ? (
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: 999,
                      fontSize: 10,
                      fontWeight: 800,
                      background: "#dcfce7",
                      color: "#166534",
                    }}
                  >
                    مطبّق
                  </span>
                ) : null}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {row.shiftStatuses.map((s) => (
                  <div
                    key={s.shift}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "4px 8px",
                      borderRadius: 8,
                      ...getAttendanceBadgeStyle(s.status),
                    }}
                  >
                    <span>
                      {s.shortLabel} — {s.shift}
                    </span>
                    <span>{s.status || "لم يُسجّل"}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function createEmptyItem(hall: HallName): InspectionItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    hall,
    model: "",
    line: "",
    machine: "",
    defect: "",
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
    "ملاحظات الفحص",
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
        r.notes,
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

function HallInspectorEntriesCard({
  reports,
  selectedHall,
}: {
  reports: SavedReport[];
  selectedHall: HallFilterValue;
}) {
  const [selectedShift, setSelectedShift] = useState<string>("الكل");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [criticalOnly, setCriticalOnly] = useState<boolean>(false);

  const q = searchQuery.trim().toLowerCase();

  const entries = reports.flatMap((rep) => {
    if (selectedShift !== "الكل" && rep.shift !== selectedShift) return [];
    const items = Array.isArray(rep.items) ? rep.items : [];
    return items
      .map((item, index) => {
        const hall = item.hall || rep.area || "صالة التجميع";
        if (selectedHall !== "all" && hall !== selectedHall) return null;
        if (criticalOnly && !item.critical) return null;

        if (q) {
          const hay = [
            rep.createdBy,
            item.model,
            item.line,
            item.machine,
            item.defect,
            item.scrap,
            item.notes,
            hall,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return null;
        }

        return {
          key: `${rep.id}-${item.id || index}`,
          reportId: rep.id,
          date: rep.date,
          shift: rep.shift,
          hall,
          createdBy: rep.createdBy,
          status: rep.status,
          item,
          doughWeights: rep.doughWeights,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  });

  const activeTitle =
    selectedHall === "all"
      ? "تقارير كل الصالات — ما نزّله المفتشون"
      : `تقارير ${selectedHall} — ما نزّله المفتشون`;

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
          <Layers size={20} color="#0284c7" />
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
            {activeTitle} ({entries.length} بند)
          </h2>
        </div>

        <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            onClick={() => setCriticalOnly((prev) => !prev)}
            style={{
              ...secondaryBtnStyle,
              background: criticalOnly ? "#fee2e2" : "#f8fafc",
              color: criticalOnly ? "#991b1b" : "#0f172a",
              borderColor: criticalOnly ? "#fca5a5" : "#cbd5e1",
            }}
          >
            <AlertTriangle size={14} />
            <span>العيوب الحرجة فقط</span>
          </button>

          <select
            value={selectedShift}
            onChange={(e) => setSelectedShift(e.target.value)}
            style={{
              ...inputControlStyle,
              width: "auto",
              padding: "7px 12px",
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
        </div>
      </div>

      <div className="no-print" style={{ position: "relative", marginBottom: 14 }}>
        <Search
          size={15}
          color="#64748b"
          style={{
            position: "absolute",
            right: 12,
            top: "50%",
            transform: "translateY(-50%)",
          }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث باسم المفتش، الطراز، العيب، أو الملاحظات..."
          style={{ ...inputControlStyle, paddingRight: 36, fontSize: 13 }}
        />
      </div>

      {entries.length === 0 ? (
        <div
          style={{
            padding: 18,
            borderRadius: 12,
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            textAlign: "center",
            fontSize: 13,
            color: "#64748b",
          }}
        >
          لا توجد بنود مطابقة للاختيار الحالي.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {entries.map(({ key, date, shift, hall, createdBy, status, item, doughWeights }) => (
            <div
              key={key}
              style={{
                border: item.critical
                  ? "1px solid #fca5a5"
                  : "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 12,
                background: item.critical ? "#fef2f2" : "#f8fafc",
                fontSize: 13,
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
                  <strong>{hall}</strong> — {shift} — {date}
                  {item.critical ? (
                    <span
                      style={{
                        marginRight: 8,
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                        background: "#fee2e2",
                        color: "#991b1b",
                      }}
                    >
                      عيب حرج
                    </span>
                  ) : null}
                </div>
                <span style={{ fontSize: 12, color: "#475569", fontWeight: 700 }}>
                  المفتش: <strong>{createdBy}</strong> |{" "}
                  {status === "submitted" ? "مقدّم" : "مسودة"}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 12,
                  fontSize: 12,
                  color: "#1e293b",
                }}
              >
                <span>
                  <strong>الطراز:</strong> {item.model || "—"}
                </span>
                {item.line ? (
                  <span>
                    <strong>الخط:</strong> {item.line}
                  </span>
                ) : null}
                {item.machine ? (
                  <span>
                    <strong>الماكينة:</strong> {item.machine}
                  </span>
                ) : null}
                {item.goodOutput ? (
                  <span>
                    <strong>الإنتاج السليم:</strong> {item.goodOutput}
                  </span>
                ) : null}
                {item.scrapCount ? (
                  <span>
                    <strong>عدد التوالف:</strong>{" "}
                    <strong style={{ color: "#dc2626" }}>{item.scrapCount}</strong>
                  </span>
                ) : null}
                {item.scrap ? (
                  <span>
                    <strong>نوع/بيان التوالف:</strong> {item.scrap}
                  </span>
                ) : null}
                {item.defect ? (
                  <span>
                    <strong>العيوب:</strong> {item.defect}
                  </span>
                ) : null}
                {item.hold ? (
                  <span>
                    <strong>الهولد:</strong> {item.hold}
                  </span>
                ) : null}
                {item.quantity ? (
                  <span>
                    <strong>الكمية:</strong> {item.quantity}
                  </span>
                ) : null}
              </div>

              {item.notes ? (
                <div
                  style={{
                    marginTop: 8,
                    padding: "8px 10px",
                    borderRadius: 8,
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                    color: "#334155",
                  }}
                >
                  <strong>ملاحظات المفتش:</strong> {item.notes}
                </div>
              ) : null}

              {item.photoNames && item.photoNames.length > 0 ? (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 11,
                    color: "#0284c7",
                    fontWeight: 700,
                  }}
                >
                  صور مرفقة: {item.photoNames.join("، ")}
                </div>
              ) : null}

              {hall === "صالة التصنيع" && doughWeights ? (
                <DoughWeightsManagerSupervisorView dough={doughWeights} />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function WeeklyAttendanceTable({
  role,
  grid,
  onChangeGrid,
  onSyncError,
  onSaveStart,
  onSaveSuccess,
  onRecordAudit,
}: {
  role: RoleType;
  grid: WeeklyAttendanceGrid;
  onChangeGrid: (next: WeeklyAttendanceGrid) => void;
  onSyncError: (msg: string) => void;
  onSaveStart: () => void;
  onSaveSuccess: (msg: string) => void;
  onRecordAudit: (
    action: AuditEntry["action"],
    details: string
  ) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [showMonthlySummary, setShowMonthlySummary] = useState(true);
  const [summaryMonth, setSummaryMonth] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );

  if (role !== "manager" && role !== "supervisor") {
    return null;
  }

  const canEdit = role === "supervisor";
  const todayIso = toIsoDateLocal(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [doubleShiftInspector, setDoubleShiftInspector] = useState(
    INSPECTOR_DIRECTORY[0]?.username || ""
  );
  const [doubleShiftDay, setDoubleShiftDay] = useState<WeekDayName>(() =>
    getArabicWeekDay(parseIsoDateLocal(todayIso))
  );
  const [doubleShiftPair, setDoubleShiftPair] = useState<"1-2" | "2-3">("1-2");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedInspector, setSelectedInspector] = useState<TeamProfile | null>(
    null
  );

  const weekDays = getWeekDaysForDate(selectedDate);
  const weekStartIso = weekDays[0]?.dateIso || selectedDate;
  const weekEndIso = weekDays[weekDays.length - 1]?.dateIso || selectedDate;

  function handleDatePick(nextIso: string) {
    if (!nextIso) return;
    setSelectedDate(nextIso);
    setDoubleShiftDay(getArabicWeekDay(parseIsoDateLocal(nextIso)));
    if (/^\d{4}-\d{2}/.test(nextIso)) {
      setSummaryMonth(nextIso.slice(0, 7));
    }
  }

  function handleDayColumnClick(dayEntry: WeekDayEntry) {
    setSelectedDate(dayEntry.dateIso);
    setDoubleShiftDay(dayEntry.weekDay);
  }

  async function setCell(
    username: string,
    dayEntry: WeekDayEntry,
    shift: ShiftName,
    value: CellStatus
  ) {
    if (!canEdit) return;
    onSaveStart();
    const next: WeeklyAttendanceGrid = {
      ...grid,
      [datedCellKey(username, dayEntry.dateIso, shift)]: value,
    };
    const ok = await saveBucketOrAlert("attendance", next, onSyncError);
    if (!ok) return;
    onChangeGrid(next);
    const inspName =
      INSPECTOR_DIRECTORY.find((i) => i.username === username)?.name || username;
    onRecordAudit(
      "تحديث تمام",
      `تحديث حالة ${inspName} يوم ${dayEntry.dateIso} (${shift}) إلى "${value || "فارغ"}"`
    );
    onSaveSuccess("تم التسجيل بنجاح");
  }

  async function applyDoubleShift() {
    if (!canEdit || !doubleShiftInspector) return;
    onSaveStart();
    const targetDayEntry =
      weekDays.find((d) => d.weekDay === doubleShiftDay) ||
      weekDays.find((d) => d.dateIso === selectedDate) ||
      weekDays[0];
    const targetDateIso = targetDayEntry?.dateIso || selectedDate;

    const s1: ShiftName =
      doubleShiftPair === "1-2" ? "الوردية الأولى" : "الوردية الثانية";
    const s2: ShiftName =
      doubleShiftPair === "1-2" ? "الوردية الثانية" : "الوردية الثالثة";
    const next: WeeklyAttendanceGrid = {
      ...grid,
      [datedCellKey(doubleShiftInspector, targetDateIso, s1)]: "حاضر",
      [datedCellKey(doubleShiftInspector, targetDateIso, s2)]: "حاضر",
    };
    const ok = await saveBucketOrAlert("attendance", next, onSyncError);
    if (!ok) return;
    onChangeGrid(next);
    const inspName =
      INSPECTOR_DIRECTORY.find((i) => i.username === doubleShiftInspector)
        ?.name || doubleShiftInspector;
    onRecordAudit(
      "تحديث تمام",
      `تطبيق ورديتين (${s1} + ${s2}) للمفتش ${inspName} بتاريخ ${targetDateIso}`
    );
    onSaveSuccess("تم التسجيل بنجاح");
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
          marginBottom: collapsed ? 0 : 14,
          paddingBottom: collapsed ? 0 : 12,
          borderBottom: collapsed ? "none" : "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CalendarCheck size={20} color="#0284c7" />
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
              جدول الحضور والغياب والإجازات للمفتشين (وردية أولى / تانية / تالتة)
            </h2>
            <div style={{ fontSize: 12, color: "#0369a1", fontWeight: 700, marginTop: 3 }}>
              أسبوع: من {weekStartIso} إلى {weekEndIso} — اليوم المحدد:{" "}
              {selectedDate}
            </div>
          </div>
        </div>

        <div className="no-print" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => handleDatePick(shiftIsoDateDays(selectedDate, -7))}
          >
            <ChevronRight size={14} />
            <span>الأسبوع السابق</span>
          </button>

          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => handleDatePick(todayIso)}
          >
            <RotateCcw size={13} />
            <span>الأسبوع الحالي</span>
          </button>

          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => handleDatePick(shiftIsoDateDays(selectedDate, 7))}
          >
            <span>الأسبوع التالي</span>
            <ChevronLeft size={14} />
          </button>

          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            <span>{collapsed ? "إظهار الجدول" : "طي الجدول"}</span>
          </button>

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
            onClick={() => exportAttendanceSheet(grid, weekDays)}
          >
            <Download size={14} />
            <span>تحميل شيت إكسل</span>
          </button>
        </div>
      </div>

      {collapsed ? null : (
        <>
          <div
            className="no-print"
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
            <label style={{ ...fieldBoxStyle, flex: "0 1 190px" }}>
              <span>تاريخ اليوم / الرجوع لأسبوع سابق</span>
              <input
                type="date"
                aria-label="تاريخ اليوم أو الرجوع لأسبوع سابق"
                value={selectedDate}
                onChange={(e) => handleDatePick(e.target.value)}
                style={inputControlStyle}
              />
            </label>

            {canEdit ? (
              <>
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

                <label style={{ ...fieldBoxStyle, flex: "0 1 155px" }}>
                  <span>اليوم</span>
                  <select
                    value={doubleShiftDay}
                    onChange={(e) => {
                      const nextDay = e.target.value as WeekDayName;
                      setDoubleShiftDay(nextDay);
                      const matchEntry = weekDays.find(
                        (wd) => wd.weekDay === nextDay
                      );
                      if (matchEntry) {
                        setSelectedDate(matchEntry.dateIso);
                      }
                    }}
                    style={inputControlStyle}
                  >
                    {weekDays.map((d) => (
                      <option key={d.dateIso} value={d.weekDay}>
                        {d.weekDay} ({d.shortDate})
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

                <button
                  type="button"
                  style={primaryBtnStyle}
                  onClick={() => void applyDoubleShift()}
                >
                  تطبيق "حاضر" في الورديتين
                </button>
              </>
            ) : null}
          </div>

          <div
            className="no-print"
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
            اضغط على اسم أي يوم لاختيار تاريخه، أو على اسم أي مفتش لفتح نافذة مكبرة تعرض كل تفاصيل الجدول.
          </div>

          <div style={{ overflowX: "auto", marginBottom: 16 }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 11,
                minWidth: 1220,
              }}
            >
              <thead>
                <tr style={{ background: "#1b225c", color: "#ffffff" }}>
                  <th
                    rowSpan={2}
                    style={{
                      border: "1px solid #334155",
                      padding: "8px 10px",
                      textAlign: "right",
                      minWidth: 170,
                      position: "sticky",
                      right: 0,
                      background: "#1b225c",
                      zIndex: 2,
                    }}
                  >
                    اسم المفتش
                  </th>
                  {weekDays.map((dayEntry) => {
                    const isPicked = dayEntry.dateIso === selectedDate;
                    return (
                      <th
                        key={dayEntry.dateIso}
                        colSpan={3}
                        onClick={() => handleDayColumnClick(dayEntry)}
                        title={`اضغط لتحديد ${dayEntry.weekDay} (${dayEntry.dateIso})`}
                        style={{
                          border: "1px solid #334155",
                          padding: "6px 4px",
                          textAlign: "center",
                          cursor: "pointer",
                          background: isPicked ? "#0284c7" : "#1b225c",
                        }}
                      >
                        <div>{dayEntry.weekDay}</div>
                        <div style={{ fontSize: 10, opacity: 0.92, marginTop: 2 }}>
                          {dayEntry.shortDate}
                        </div>
                      </th>
                    );
                  })}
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
                <tr style={{ background: "#26307a", color: "#f8fafc" }}>
                  {weekDays.map((dayEntry) =>
                    SHIFTS.map((shift) => (
                      <th
                        key={`${dayEntry.dateIso}-${shift}`}
                        style={{
                          border: "1px solid #334155",
                          padding: "4px 2px",
                          textAlign: "center",
                          minWidth: 48,
                        }}
                        title={`${dayEntry.weekDay} (${dayEntry.dateIso}) — ${shift}`}
                      >
                        {SHORT_SHIFT_LABELS[shift]}
                      </th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody>
                {INSPECTOR_DIRECTORY.map((insp) => {
                  const sum = computeInspectorWeekSummary(insp, grid, weekDays);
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
                      {weekDays.map((dayEntry) =>
                        SHIFTS.map((shift) => {
                          const val = readInspectorShiftStatus(
                            grid,
                            insp.username,
                            dayEntry.dateIso,
                            shift
                          );
                          const st = getStatusStyle(val);
                          return (
                            <td
                              key={`${insp.username}-${dayEntry.dateIso}-${shift}`}
                              style={{
                                border: "1px solid #cbd5e1",
                                padding: 2,
                                textAlign: "center",
                                ...st,
                              }}
                            >
                              {canEdit ? (
                                <select
                                  aria-label={`${insp.name} - ${dayEntry.weekDay} (${dayEntry.dateIso}) - ${shift}`}
                                  value={val}
                                  onChange={(e) =>
                                    void setCell(
                                      insp.username,
                                      dayEntry,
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
                          <div style={{ color: "#15803d", fontWeight: 800 }}>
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

          <div
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 14,
              background: "#f8fafc",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: showMonthlySummary ? 12 : 0,
              }}
            >
              <strong style={{ fontSize: 14, color: "#1b225c" }}>
                ملخص شهري سريع للمفتشين ({summaryMonth})
              </strong>

              <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <input
                  type="month"
                  aria-label="شهر الملخص السريع"
                  value={summaryMonth}
                  onChange={(e) => setSummaryMonth(e.target.value)}
                  style={{
                    ...inputControlStyle,
                    width: "auto",
                    padding: "6px 10px",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                />
                <button
                  type="button"
                  style={secondaryBtnStyle}
                  onClick={() => setShowMonthlySummary((s) => !s)}
                >
                  <span>{showMonthlySummary ? "إخفاء الملخص الشهري" : "إظهار الملخص الشهري"}</span>
                </button>
              </div>
            </div>

            {showMonthlySummary ? (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: 12,
                    background: "#ffffff",
                  }}
                >
                  <thead>
                    <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                      <th style={{ border: "1px solid #cbd5e1", padding: "7px 10px", textAlign: "right" }}>
                        المفتش
                      </th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "7px 8px", textAlign: "center" }}>
                        إجمالي الحضور (ورديات)
                      </th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "7px 8px", textAlign: "center" }}>
                        إجمالي الغياب (ورديات)
                      </th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "7px 8px", textAlign: "center" }}>
                        إجمالي الإجازات (ورديات)
                      </th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "7px 8px", textAlign: "center" }}>
                        أيام مطبّق
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {INSPECTOR_DIRECTORY.map((insp) => {
                      const mSum = computeInspectorMonthSummary(
                        insp,
                        grid,
                        summaryMonth
                      );
                      return (
                        <tr key={insp.username}>
                          <td style={{ border: "1px solid #e2e8f0", padding: "6px 10px", fontWeight: 700 }}>
                            {insp.name}
                          </td>
                          <td style={{ border: "1px solid #e2e8f0", padding: "6px 8px", textAlign: "center", color: "#15803d", fontWeight: 800 }}>
                            {mSum.presentShifts}
                          </td>
                          <td style={{ border: "1px solid #e2e8f0", padding: "6px 8px", textAlign: "center", color: "#dc2626", fontWeight: 800 }}>
                            {mSum.absentShifts}
                          </td>
                          <td style={{ border: "1px solid #e2e8f0", padding: "6px 8px", textAlign: "center", color: "#1e40af", fontWeight: 800 }}>
                            {mSum.leaveShifts}
                          </td>
                          <td style={{ border: "1px solid #e2e8f0", padding: "6px 8px", textAlign: "center", color: "#0284c7", fontWeight: 800 }}>
                            {mSum.doubleDays}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </>
      )}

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
                  أسبوع: {weekStartIso} إلى {weekEndIso} — جميع الأيام والورديات والملخص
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
                  onClick={() => exportAttendanceSheet(grid, weekDays)}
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
                  const sum = computeInspectorWeekSummary(insp, grid, weekDays);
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
                            <span style={{ color: "#15803d", marginRight: 8 }}>
                              | مطبّق: {sum.doubleDays} يوم
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(155px, 1fr))",
                          gap: 8,
                        }}
                      >
                        {weekDays.map((dayEntry) => (
                          <div
                            key={dayEntry.dateIso}
                            style={{
                              background: "#ffffff",
                              border: "1px solid #e2e8f0",
                              borderRadius: 10,
                              padding: 8,
                              fontSize: 12,
                            }}
                          >
                            <div style={{ fontWeight: 800, marginBottom: 6 }}>
                              {dayEntry.weekDay}{" "}
                              <span style={{ color: "#64748b", fontWeight: 600 }}>
                                ({dayEntry.shortDate})
                              </span>
                            </div>
                            {SHIFTS.map((shift) => {
                              const val =
                                readInspectorShiftStatus(
                                  grid,
                                  insp.username,
                                  dayEntry.dateIso,
                                  shift
                                ) || "—";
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
  const [collapsed, setCollapsed] = useState(true);

  if (role !== "manager" && role !== "supervisor") {
    return null;
  }

  return (
    <section className="no-print" style={cardStyle}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: collapsed ? 0 : 14,
          paddingBottom: collapsed ? 0 : 10,
          borderBottom: collapsed ? "none" : "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Users size={19} color="#0284c7" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
            فريق الجودة وأسماء الدخول والبريد الإلكتروني ({ALL_PROFILES.length})
          </h2>
        </div>

        <button
          type="button"
          style={secondaryBtnStyle}
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          <span>{collapsed ? "عرض القائمة" : "إخفاء القائمة"}</span>
        </button>
      </div>

      {collapsed ? null : (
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
                <span dir="ltr" style={{ color: "#15803d", fontWeight: 700 }}>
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
                  <span dir="ltr" style={{ color: "#15803d", fontWeight: 700 }}>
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
                  <div dir="ltr" style={{ color: "#15803d", fontSize: 11 }}>
                    {insp.email}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function AuditLogCard({ logs }: { logs: AuditEntry[] }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="no-print" style={cardStyle}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: collapsed ? 0 : 12,
          paddingBottom: collapsed ? 0 : 10,
          borderBottom: collapsed ? "none" : "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <History size={19} color="#0284c7" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
            سجل النشاط والتعديلات ({logs.length})
          </h2>
        </div>

        <button
          type="button"
          style={secondaryBtnStyle}
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          <span>{collapsed ? "عرض السجل" : "طي السجل"}</span>
        </button>
      </div>

      {collapsed ? null : logs.length === 0 ? (
        <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
          لا توجد حركات مسجلة في السجل بعد.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 280, overflowY: "auto" }}>
          {logs.slice(0, 30).map((entry) => (
            <div
              key={entry.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: "8px 12px",
                background: "#f8fafc",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                fontSize: 12,
              }}
            >
              <div>
                <strong style={{ color: "#1b225c" }}>[{entry.action}]</strong>{" "}
                <span>{entry.details}</span>
              </div>
              <div style={{ color: "#64748b", fontSize: 11 }}>
                بواسطة: <strong>{entry.actor}</strong> — {entry.timestamp}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PrintApprovalSheetModal({
  open,
  onClose,
  rows,
  selectedHall,
  fromDate,
  toDate,
  selectedMonth,
  totalScrap,
  overallRate,
  totalGood,
  totalCritical,
  actorName,
}: {
  open: boolean;
  onClose: () => void;
  rows: FlattenedRow[];
  selectedHall: HallFilterValue;
  fromDate: string;
  toDate: string;
  selectedMonth: string;
  totalScrap: number;
  overallRate: string;
  totalGood: number;
  totalCritical: number;
  actorName: string;
}) {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#ffffff",
          borderRadius: 16,
          padding: 24,
          maxWidth: 980,
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          color: "#0f172a",
          boxSizing: "border-box",
        }}
      >
        <div
          className="no-print"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingBottom: 12,
            marginBottom: 16,
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <strong style={{ fontSize: 15 }}>معاينة تقرير الطباعة / PDF للاعتماد</strong>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              style={primaryBtnStyle}
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.print();
                }
              }}
            >
              <Printer size={14} />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button type="button" style={secondaryBtnStyle} onClick={onClose}>
              <X size={14} />
              <span>إغلاق</span>
            </button>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid #1b225c",
            paddingBottom: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: "#1b225c" }}>
              تقرير جودة الفحص والتوالف — CHLORIDE QA
            </h2>
            <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
              الصالة: <strong>{selectedHall === "all" ? "كل الصالات" : selectedHall}</strong>{" "}
              {selectedMonth ? `| الشهر: ${selectedMonth}` : ""}
              {fromDate ? `| من: ${fromDate}` : ""}
              {toDate ? `| إلى: ${toDate}` : ""}
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#64748b", textAlign: "left" }}>
            <div>مُعد التقرير: {actorName}</div>
            <div>تاريخ الطباعة: {new Date().toLocaleString("ar-EG")}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          <div style={{ ...kpiCardStyle, borderRight: "4px solid #dc2626" }}>
            <div style={{ fontSize: 11, color: "#64748b" }}>إجمالي التوالف</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#dc2626" }}>{totalScrap}</div>
          </div>
          <div style={{ ...kpiCardStyle, borderRight: "4px solid #0284c7" }}>
            <div style={{ fontSize: 11, color: "#64748b" }}>نسبة التوالف العامة</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#0284c7" }}>{overallRate}</div>
          </div>
          <div style={{ ...kpiCardStyle, borderRight: "4px solid #16a34a" }}>
            <div style={{ fontSize: 11, color: "#64748b" }}>الإنتاج السليم</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#15803d" }}>{totalGood}</div>
          </div>
          <div style={{ ...kpiCardStyle, borderRight: "4px solid #1b225c" }}>
            <div style={{ fontSize: 11, color: "#64748b" }}>العيوب الحرجة</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#1b225c" }}>{totalCritical}</div>
          </div>
        </div>

        <div style={{ overflowX: "auto", marginBottom: 24 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
            <thead>
              <tr style={{ background: "#f1f5f9" }}>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>التاريخ</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>الوردية</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>الصالة</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>الطراز</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>نوع التوالف / العيب</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>عدد التوالف</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>حرج</th>
                <th style={{ border: "1px solid #cbd5e1", padding: 6 }}>المفتش</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ border: "1px solid #cbd5e1", padding: 12, textAlign: "center" }}>
                    لا توجد بنود مطابقة للفلاتر الحالية.
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={`${r.id}-${i}`}>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6 }}>{r.date}</td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6 }}>{r.shift}</td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6 }}>{r.hall}</td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6 }}>{r.model || "—"}</td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6 }}>{r.scrapTypeLabel}</td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6, textAlign: "center", fontWeight: 700 }}>
                      {r.numericScrap}
                    </td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6, textAlign: "center" }}>
                      {r.critical ? "نعم" : "لا"}
                    </td>
                    <td style={{ border: "1px solid #cbd5e1", padding: 6 }}>{r.createdBy}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 16,
            paddingTop: 12,
            borderTop: "1px solid #cbd5e1",
            fontSize: 12,
          }}
        >
          <div style={{ border: "1px dashed #94a3b8", borderRadius: 10, padding: 12, minHeight: 72 }}>
            <strong>توقيع المفتش:</strong>
          </div>
          <div style={{ border: "1px dashed #94a3b8", borderRadius: 10, padding: 12, minHeight: 72 }}>
            <strong>اعتماد مشرف الجودة:</strong>
          </div>
          <div style={{ border: "1px dashed #94a3b8", borderRadius: 10, padding: 12, minHeight: 72 }}>
            <strong>اعتماد مدير الجودة:</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnalyticsAndHallsDashboard({
  reports,
  role,
  selectedHallFilter,
  onChangeHallFilter,
  actorName,
}: {
  reports: SavedReport[];
  role: RoleType;
  selectedHallFilter: HallFilterValue;
  onChangeHallFilter: (next: HallFilterValue) => void;
  actorName: string;
}) {
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<string>("الكل");
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [printOpen, setPrintOpen] = useState<boolean>(false);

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
      selectedHallFilter === "all" || row.hall === selectedHallFilter;
    const matchMonth =
      !selectedMonthFilter || row.date.startsWith(selectedMonthFilter);
    const matchFrom = !fromDate || (row.date !== "—" && row.date >= fromDate);
    const matchTo = !toDate || (row.date !== "—" && row.date <= toDate);
    return matchShift && matchHall && matchMonth && matchFrom && matchTo;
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
          <BarChart3 size={20} color="#0284c7" />
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
            داشبورد تحليل التوالف وأنواعها ({role === "manager" ? "للمدير" : "للمشرفين"})
          </h2>
        </div>

        <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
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
            onChange={(e) =>
              onChangeHallFilter(e.target.value as HallFilterValue)
            }
            style={{
              ...inputControlStyle,
              width: "auto",
              padding: "7px 10px",
              fontSize: 12,
            }}
          >
            <option value="all">كل الصالات</option>
            {HALLS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>

          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => setPrintOpen(true)}
          >
            <Printer size={14} />
            <span>طباعة / PDF للاعتماد</span>
          </button>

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

      <div
        className="no-print"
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
        <label style={{ ...fieldBoxStyle, flex: "0 1 170px" }}>
          <span>شهر محدد</span>
          <input
            type="month"
            aria-label="شهر محدد"
            value={selectedMonthFilter}
            onChange={(e) => setSelectedMonthFilter(e.target.value)}
            style={{ ...inputControlStyle, padding: "7px 10px", fontSize: 12 }}
          />
        </label>

        <label style={{ ...fieldBoxStyle, flex: "0 1 175px" }}>
          <span>من تاريخ</span>
          <input
            type="date"
            aria-label="من تاريخ"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            style={{ ...inputControlStyle, padding: "7px 10px", fontSize: 12 }}
          />
        </label>

        <label style={{ ...fieldBoxStyle, flex: "0 1 175px" }}>
          <span>إلى تاريخ</span>
          <input
            type="date"
            aria-label="إلى تاريخ"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            style={{ ...inputControlStyle, padding: "7px 10px", fontSize: 12 }}
          />
        </label>

        {selectedMonthFilter || fromDate || toDate ? (
          <button
            type="button"
            style={secondaryBtnStyle}
            onClick={() => {
              setSelectedMonthFilter("");
              setFromDate("");
              setToDate("");
            }}
          >
            <span>تفريغ فلاتر التاريخ</span>
          </button>
        ) : null}
      </div>

      {totalCriticalAll > 0 || (latestDay && latestDay.isIncreased) ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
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
            {totalCriticalAll > 0
              ? `يوجد (${totalCriticalAll}) عيب حرج مسجل — `
              : ""}
            {latestDay && latestDay.isIncreased
              ? `زيادة توالف في يوم (${latestDay.date}) بقيمة (${latestDay.totalScrap}) (+${latestDay.diffFromPrev} عن اليوم السابق).`
              : "يرجى متابعة البنود الحرجة."}
          </span>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 14px",
            borderRadius: 12,
            marginBottom: 14,
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <CheckCircle2 size={16} />
          <span>حالة التشغيل مستقرة — لا توجد عيوب حرجة أو ارتفاع مفاجئ في التوالف.</span>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #dc2626" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            إجمالي التوالف
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#dc2626", marginTop: 4 }}>
            {totalScrapAll}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #0284c7" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            نسبة التوالف العامة
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            {overallScrapRate}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #16a34a" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            الإنتاج السليم
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#15803d", marginTop: 4 }}>
            {totalGoodAll}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderRight: "4px solid #1b225c" }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            العيوب الحرجة
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#1b225c", marginTop: 4 }}>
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
          <TrendingUp size={17} color="#0284c7" />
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

      <PrintApprovalSheetModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        rows={filteredRows}
        selectedHall={selectedHallFilter}
        fromDate={fromDate}
        toDate={toDate}
        selectedMonth={selectedMonthFilter}
        totalScrap={totalScrapAll}
        overallRate={overallScrapRate}
        totalGood={totalGoodAll}
        totalCritical={totalCriticalAll}
        actorName={actorName}
      />
    </section>
  );
}

function HallFields({
  item,
  hall,
  onChange,
}: {
  item: InspectionItem;
  hall: HallName;
  onChange: <K extends keyof InspectionItem>(
    field: K,
    value: InspectionItem[K]
  ) => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 14 }}>
      <label style={fieldBoxStyle}>
        <span>الطراز</span>
        <input
          value={item.model}
          onChange={(e) => onChange("model", e.target.value)}
          placeholder="اكتب الطراز يدوياً"
          style={inputControlStyle}
        />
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
            <input
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              placeholder="اكتب العيب أو المشكلة يدوياً"
              style={inputControlStyle}
            />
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
            <input
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              placeholder="اكتب العيب أو المشكلة يدوياً"
              style={inputControlStyle}
            />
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
            <input
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              placeholder="اكتب العيب أو المشكلة يدوياً"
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
            <input
              value={item.defect}
              onChange={(e) => onChange("defect", e.target.value)}
              placeholder="اكتب العيب أو المشكلة يدوياً"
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
  const todayStr = toIsoDateLocal(new Date());
  const [currentUser, setCurrentUser] = useState<ActiveUser>(() =>
    resolveSessionUser()
  );
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [weeklyGrid, setWeeklyGrid] = useState<WeeklyAttendanceGrid>({});
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

  const [topHallChoice, setTopHallChoice] = useState<HallFilterValue>("all");

  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState(todayStr);
  const [shift, setShift] = useState<ShiftName>("الوردية الأولى");
  const [area, setArea] = useState<HallName>("صالة التجميع");
  const [items, setItems] = useState<InspectionItem[]>(() => [
    createEmptyItem("صالة التجميع"),
  ]);
  const [doughWeights, setDoughWeights] = useState<DoughWeightsData>(() =>
    createDefaultDoughWeights(todayStr, "A")
  );

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function showSaveStart() {
    setIsSaving(true);
    setFeedback(null);
  }

  function showSyncError(msg: string) {
    setIsSaving(false);
    setFeedback({ type: "error", text: msg });
  }

  function showSaveSuccess(msg: string) {
    setIsSaving(false);
    setFeedback({ type: "success", text: msg });
  }

  function recordAudit(action: AuditEntry["action"], details: string) {
    const entry: AuditEntry = {
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      actor: currentUser.name,
      details,
      timestamp: new Date().toLocaleString("ar-EG"),
    };
    setAuditLogs((prev) => {
      const next = [entry, ...prev].slice(0, 100);
      void saveBucketOrAlert("audit_log", next, () => {});
      return next;
    });
  }

  useEffect(() => {
    if (!feedback || feedback.type !== "success") return;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  // مراقبة الجلسة الواحدة: أي دخول جديد بنفس الحساب يطرد الجلسة القديمة فوراً
  useEffect(() => {
    const resolved = resolveSessionUser();
    setCurrentUser(resolved);

    const userKey = (resolved.username || resolved.email || "").trim().toLowerCase();
    if (!userKey) return;

    let cancelled = false;

    const enforceSingleSession = async () => {
      try {
        const isValid = await verifySingleSession(userKey);
        if (!cancelled && !isValid) {
          clearLocalSessionStorage();
          if (typeof window !== "undefined") {
            window.location.replace("/");
          }
        }
      } catch {
        // تجاهل الأخطاء الشبكية المؤقتة حتى لا يطرد المستخدم بالخطأ
      }
    };

    void claimSingleSession(userKey).catch(() => {});

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void enforceSingleSession();
      }
    }, 5000);

    const handleFocus = () => {
      void enforceSingleSession();
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void enforceSingleSession();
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
  }, []);

  useEffect(() => {
    let active = true;

    async function syncFromCloud() {
      const [remoteReports, remoteAttendance, remoteAudit] = await Promise.all([
        loadBucket<SavedReport[]>("reports", []),
        loadBucket<WeeklyAttendanceGrid>("attendance", {}),
        loadBucket<AuditEntry[]>("audit_log", []),
      ]);
      if (!active) return;
      setSavedReports(Array.isArray(remoteReports) ? remoteReports : []);
      setWeeklyGrid(
        remoteAttendance && typeof remoteAttendance === "object"
          ? remoteAttendance
          : {}
      );
      setAuditLogs(Array.isArray(remoteAudit) ? remoteAudit : []);
      const err = getLastSyncError();
      if (err) {
        setFeedback({ type: "error", text: err });
      }
    }

    void syncFromCloud();
    const channel = subscribeStoreChanges(() => {
      void syncFromCloud();
    });

    return () => {
      active = false;
      channel.unsubscribe();
    };
  }, []);

  const isManager = currentUser.role === "manager";
  const isSupervisor = currentUser.role === "supervisor";
  const isInspector = currentUser.role === "inspector";

  function countItemsInHall(hall: HallName): number {
    return savedReports.reduce((total, rep) => {
      const repItems = Array.isArray(rep.items) ? rep.items : [];
      const matching = repItems.filter(
        (it) => (it.hall || rep.area || "صالة التجميع") === hall
      );
      return total + matching.length;
    }, 0);
  }

  function handleSelectTopHall(next: HallFilterValue) {
    setTopHallChoice(next);
    if (next !== "all") {
      setArea(next);
      setItems((prev) => prev.map((it) => ({ ...it, hall: next })));
    }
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
    setDoughWeights(
      report.doughWeights
        ? {
            ...report.doughWeights,
            rightWeights: [...report.doughWeights.rightWeights],
            leftWeights: [...report.doughWeights.leftWeights],
          }
        : createDefaultDoughWeights(report.date || todayStr, "A")
    );
    setFeedback({
      type: "success",
      text: `جاري تعديل التقرير (${report.area} — ${report.shift} — ${report.date}).`,
    });
  }

  async function deleteReport(reportId: string) {
    if (!isSupervisor) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm("هل أنت متأكد من حذف هذا التقرير؟")
    ) {
      return;
    }
    const target = savedReports.find((r) => r.id === reportId);
    showSaveStart();
    const next = savedReports.filter((r) => r.id !== reportId);
    const ok = await saveBucketOrAlert("reports", next, showSyncError);
    if (!ok) return;
    setSavedReports(next);
    if (editingReportId === reportId) {
      setEditingReportId(null);
    }
    recordAudit(
      "حذف تقرير",
      target
        ? `حذف تقرير ${target.area} — ${target.shift} — ${target.date}`
        : `حذف تقرير ${reportId}`
    );
    showSaveSuccess("تم التسجيل بنجاح");
  }

  async function persistReport(status: "draft" | "submitted") {
    if (isManager) return;
    showSaveStart();
    const normalizedItems = items.map((it) => ({ ...it, hall: area }));
    const effectiveDough =
      area === "صالة التصنيع" ? doughWeights : undefined;
    const nowIso = new Date().toISOString();

    if (editingReportId) {
      const target = savedReports.find((r) => r.id === editingReportId);
      if (!target || !canEditReport(target)) {
        setIsSaving(false);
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
              doughWeights: effectiveDough,
              updatedAt: nowIso,
            }
          : r
      );
      const ok = await saveBucketOrAlert("reports", next, showSyncError);
      if (!ok) return;
      setSavedReports(next);
      setEditingReportId(null);
      setItems([createEmptyItem(area)]);
      setDoughWeights(createDefaultDoughWeights(todayStr, "A"));
      recordAudit(
        "تعديل تقرير",
        `تعديل تقرير ${area} — ${shift} — ${reportDate} (${
          status === "submitted" ? "مقدّم" : "مسودة"
        })`
      );
      showSaveSuccess("تم التسجيل بنجاح");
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
      doughWeights: effectiveDough,
      savedAt: nowIso,
    };

    const next = [newReport, ...savedReports];
    const ok = await saveBucketOrAlert("reports", next, showSyncError);
    if (!ok) return;
    setSavedReports(next);
    setItems([createEmptyItem(area)]);
    setDoughWeights(createDefaultDoughWeights(todayStr, "A"));
    recordAudit(
      "إضافة تقرير",
      `تسجيل تقرير ${area} — ${shift} — ${reportDate} (${normalizedItems.length} بند)`
    );
    showSaveSuccess("تم التسجيل بنجاح");
  }

  const visibleReports = isInspector
    ? savedReports.filter((r) => r.createdByUsername === currentUser.username)
    : savedReports;

  const totalAllHallItems = HALLS.reduce(
    (sum, h) => sum + countItemsInHall(h),
    0
  );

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
      <style>{`@media print { .no-print { display: none !important; } body { background: #ffffff !important; } }`}</style>

      <BrandHeaderBar
        user={currentUser}
        isManager={isManager}
        isSupervisor={isSupervisor}
        onLogout={() => void handleLogoutToLogin(currentUser.username)}
      />

      {isInspector ? (
        <InspectorMonthlyAttendanceCard user={currentUser} grid={weeklyGrid} />
      ) : null}

      {isManager || isSupervisor ? (
        <section
          className="no-print"
          style={{
            ...cardStyle,
            background: "#f0f9ff",
            borderColor: "#bae6fd",
            padding: 14,
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 10,
            }}
          >
            <strong style={{ fontSize: 14, color: "#1b225c" }}>
              تقارير الصالات — اختر الصالة لعرض ما نزّله المفتشون:
            </strong>
            <span style={{ fontSize: 12, color: "#0369a1", fontWeight: 700 }}>
              {topHallChoice === "all"
                ? `المعروض: كل الصالات (${totalAllHallItems} بند)`
                : `الصالة المختارة: ${topHallChoice}`}
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              onClick={() => handleSelectTopHall("all")}
              style={{
                ...secondaryBtnStyle,
                background: topHallChoice === "all" ? "#1b225c" : "#ffffff",
                color: topHallChoice === "all" ? "#ffffff" : "#0f172a",
                borderColor: topHallChoice === "all" ? "#1b225c" : "#cbd5e1",
              }}
            >
              <span>كل الصالات</span>
              <span
                style={{
                  padding: "1px 7px",
                  borderRadius: 999,
                  fontSize: 11,
                  background:
                    topHallChoice === "all"
                      ? "rgba(255,255,255,0.22)"
                      : "#e2e8f0",
                }}
              >
                {totalAllHallItems}
              </span>
            </button>

            {HALLS.map((h) => {
              const active = topHallChoice === h;
              const cnt = countItemsInHall(h);
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => handleSelectTopHall(h)}
                  style={{
                    ...secondaryBtnStyle,
                    background: active ? "#1b225c" : "#ffffff",
                    color: active ? "#ffffff" : "#0f172a",
                    borderColor: active ? "#1b225c" : "#cbd5e1",
                  }}
                >
                  <span>{h}</span>
                  <span
                    style={{
                      padding: "1px 7px",
                      borderRadius: 999,
                      fontSize: 11,
                      background: active ? "rgba(255,255,255,0.22)" : "#e2e8f0",
                    }}
                  >
                    {cnt}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {isSaving ? (
        <div
          style={{
            marginBottom: 16,
            padding: "12px 14px",
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
            background: "#f0f9ff",
            color: "#0369a1",
            border: "1px solid #bae6fd",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Loader2 size={16} />
          <span>جاري الحفظ...</span>
        </div>
      ) : null}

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
            direction: feedback.type === "error" ? "ltr" : "rtl",
            textAlign: feedback.type === "error" ? "left" : "right",
            wordBreak: "break-word",
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      {isManager || isSupervisor ? (
        <>
          <HallInspectorEntriesCard
            reports={savedReports}
            selectedHall={topHallChoice}
          />
          <AnalyticsAndHallsDashboard
            reports={savedReports}
            role={currentUser.role}
            selectedHallFilter={topHallChoice}
            onChangeHallFilter={handleSelectTopHall}
            actorName={currentUser.name}
          />
          <WeeklyAttendanceTable
            role={currentUser.role}
            grid={weeklyGrid}
            onChangeGrid={setWeeklyGrid}
            onSyncError={showSyncError}
            onSaveStart={showSaveStart}
            onSaveSuccess={showSaveSuccess}
            onRecordAudit={recordAudit}
          />
          <AuditLogCard logs={auditLogs} />
          <QualityTeamDirectoryCard role={currentUser.role} />
        </>
      ) : null}

      {isSupervisor || isInspector ? (
        <section className="no-print" style={cardStyle}>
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
              <ClipboardList size={19} color="#0284c7" />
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
                  setItems([createEmptyItem(area)]);
                  setDoughWeights(createDefaultDoughWeights(todayStr, "A"));
                }}
              >
                إلغاء التعديل
              </button>
            ) : null}
          </div>

          {/* التاريخ والوردية والصالة؛ وفي صالة التصنيع يظهران فوق أول بند مباشرة */}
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
                setItems((prev) => [...prev, createEmptyItem(area)])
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

          {/* قسم مستقل أسفل الحقول بعنوان "أوزان العجينة" في صالة التصنيع */}
          {area === "صالة التصنيع" ? (
            <DoughWeightsInspectorBlock
              dough={doughWeights}
              onChangeDough={setDoughWeights}
            />
          ) : null}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
            <button
              type="button"
              style={secondaryBtnStyle}
              onClick={() => void persistReport("draft")}
            >
              <Save size={16} />
              <span>{editingReportId ? "حفظ التعديل كمسودة" : "حفظ كمسودة"}</span>
            </button>
            <button
              type="button"
              style={primaryBtnStyle}
              onClick={() => void persistReport("submitted")}
            >
              <Send size={16} />
              <span>{editingReportId ? "تحديث التقرير" : "تقديم التقرير"}</span>
            </button>
          </div>
        </section>
      ) : null}

      <section className="no-print" style={cardStyle}>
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
                      onClick={() => void deleteReport(rep.id)}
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
