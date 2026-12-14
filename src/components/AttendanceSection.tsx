import React, { useState } from "react";
import { ShiftOption, UserRole } from "../chlorideConfig";

export interface AttendanceRow {
  id: string;
  date: string;
  inspectorName: string;
  shift: ShiftOption;
  status: string;
}

interface AttendanceSectionProps {
  role: UserRole;
  currentInspectorName: string;
  records: AttendanceRow[];
  onAddRecord: (row: Omit<AttendanceRow, "id">) => void;
}

export const AttendanceSection: React.FC<AttendanceSectionProps> = ({
  role,
  currentInspectorName,
  records,
  onAddRecord,
}) => {
  const [inspectorName, setInspectorName] = useState(currentInspectorName);
  const [date, setDate] = useState("2026-12-14");
  const [shift, setShift] = useState<ShiftOption>("A");
  const [status, setStatus] = useState("حاضر");

  const visibleRows =
    role === "inspector"
      ? records.filter((r) => r.inspectorName === currentInspectorName)
      : records;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "supervisor") return;
    onAddRecord({ date, inspectorName, shift, status });
  };

  return (
    <div dir="rtl" className="chloride-card">
      <h3>تمام الحضور</h3>

      {role === "supervisor" && (
        <form onSubmit={handleAdd} className="inputs-grid" style={{ marginBottom: 16 }}>
          <input
            type="text"
            value={inspectorName}
            onChange={(e) => setInspectorName(e.target.value)}
            placeholder="اسم المفتش"
            required
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <select value={shift} onChange={(e) => setShift(e.target.value as ShiftOption)}>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
          <input
            type="text"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="الحالة"
            required
          />
          <button type="submit" className="btn-primary">
            إضافة تمام
          </button>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>المفتش</th>
              <th>الوردية</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((r) => (
              <tr key={r.id}>
                <td>{r.date}</td>
                <td>{r.inspectorName}</td>
                <td>{r.shift}</td>
                <td>{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

