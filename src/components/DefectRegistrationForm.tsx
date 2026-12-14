import React, { useState } from "react";
import {
  CHLORIDE_DEPARTMENTS,
  DEPARTMENT_LIST,
  DepartmentKey,
  ShiftOption,
} from "../chlorideConfig";

export interface ModelDefectEntry {
  id: string;
  model: string;
  goodQty: string;
  defectQty: string;
  problem: string;
  holdQty: string;
}

const createEmptyModel = (): ModelDefectEntry => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  model: "",
  goodQty: "",
  defectQty: "",
  problem: "",
  holdQty: "",
});

export const DefectRegistrationForm: React.FC = () => {
  const [dept, setDept] = useState<DepartmentKey>("manufacturing");
  const [shift, setShift] = useState<ShiftOption>("A");
  const [equipment, setEquipment] = useState<string>(
    CHLORIDE_DEPARTMENTS.manufacturing.equipmentOptions[0]
  );
  const [models, setModels] = useState<ModelDefectEntry[]>([createEmptyModel()]);

  const currentDept = CHLORIDE_DEPARTMENTS[dept];

  const handleSelectDepartment = (nextDept: DepartmentKey) => {
    setDept(nextDept);
    setEquipment(CHLORIDE_DEPARTMENTS[nextDept].equipmentOptions[0]);
    setModels([createEmptyModel()]);
  };

  const handleAddModel = () => {
    setModels((prev) => [...prev, createEmptyModel()]);
  };

  const handleRemoveModel = (id: string) => {
    setModels((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  const handleModelChange = (
    id: string,
    field: keyof Omit<ModelDefectEntry, "id">,
    value: string
  ) => {
    setModels((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      department: currentDept.label,
      shift,
      equipment,
      items: models,
    };
    console.log("Saved Defect Payload:", payload);
    setModels([createEmptyModel()]);
  };

  return (
    <form onSubmit={handleSubmit} dir="rtl" className="chloride-card">
      <h3>تسجيل توالف — {currentDept.label}</h3>

      {/* اختيار القسم (4 أقسام فقط) */}
      <div className="choice-row">
        {DEPARTMENT_LIST.map((item) => (
          <button
            type="button"
            key={item.key}
            className={`choice-btn ${dept === item.key ? "active" : ""}`}
            onClick={() => handleSelectDepartment(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* الوردية اختيارات */}
      <div className="field-block">
        <label>الوردية</label>
        <div className="choice-row">
          {currentDept.shifts.map((s) => (
            <button
              type="button"
              key={s}
              className={`choice-btn ${shift === s ? "active" : ""}`}
              onClick={() => setShift(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* الماكينة أو الخط اختيارات حسب القسم */}
      <div className="field-block">
        <label>{currentDept.equipmentLabel}</label>
        <div className="choice-row">
          {currentDept.equipmentOptions.map((opt) => (
            <button
              type="button"
              key={opt}
              className={`choice-btn ${equipment === opt ? "active" : ""}`}
              onClick={() => setEquipment(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* أكثر من طراز بمشكلة مختلفة */}
      <div className="models-box">
        <div className="models-box-header">
          <strong>الطرازات والمشاكل</strong>
          <button type="button" className="btn-secondary" onClick={handleAddModel}>
            + إضافة طراز آخر
          </button>
        </div>

        {models.map((row, idx) => (
          <div key={row.id} className="model-card">
            <div className="model-card-header">
              <span>طراز #{idx + 1}</span>
              {models.length > 1 && (
                <button
                  type="button"
                  className="btn-remove"
                  onClick={() => handleRemoveModel(row.id)}
                >
                  حذف
                </button>
              )}
            </div>

            <div className="inputs-grid">
              {currentDept.fields.includes("model") && (
                <input
                  type="text"
                  placeholder="الطراز (كتابة يدوية)"
                  value={row.model}
                  onChange={(e) => handleModelChange(row.id, "model", e.target.value)}
                  required
                />
              )}

              {currentDept.fields.includes("goodQty") && (
                <input
                  type="number"
                  min="0"
                  placeholder="إنتاج سليم (كتابة يدوية)"
                  value={row.goodQty}
                  onChange={(e) => handleModelChange(row.id, "goodQty", e.target.value)}
                  required
                />
              )}

              {currentDept.fields.includes("defectQty") && (
                <input
                  type="number"
                  min="0"
                  placeholder="التوالف (كتابة يدوية)"
                  value={row.defectQty}
                  onChange={(e) => handleModelChange(row.id, "defectQty", e.target.value)}
                  required
                />
              )}

              {currentDept.fields.includes("problem") && (
                <input
                  type="text"
                  placeholder="المشكلة (كتابة يدوية)"
                  value={row.problem}
                  onChange={(e) => handleModelChange(row.id, "problem", e.target.value)}
                  required
                />
              )}

              {currentDept.fields.includes("holdQty") && (
                <input
                  type="number"
                  min="0"
                  placeholder="كمية الحجز (كتابة يدوية)"
                  value={row.holdQty}
                  onChange={(e) => handleModelChange(row.id, "holdQty", e.target.value)}
                  required
                />
              )}
            </div>
          </div>
        ))}
      </div>

      <button type="submit" className="btn-primary">
        حفظ السجل
      </button>
    </form>
  );
};

