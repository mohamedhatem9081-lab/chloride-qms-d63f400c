
export type DepartmentKey = "manufacturing" | "assembly" | "shipping" | "packaging";
export type ShiftOption = "A" | "B" | "C";
export type UserRole = "inspector" | "supervisor";

export interface DepartmentConfig {
  key: DepartmentKey;
  label: string;
  shifts: ShiftOption[];
  equipmentLabel: "الماكينة" | "الخط";
  equipmentOptions: string[];
  fields: Array<"model" | "goodQty" | "defectQty" | "problem" | "holdQty">;
}

export const CHLORIDE_DEPARTMENTS: Record<DepartmentKey, DepartmentConfig> = {
  manufacturing: {
    key: "manufacturing",
    label: "قسم التصنيع",
    shifts: ["A", "B", "C"],
    equipmentLabel: "الماكينة",
    equipmentOptions: ["الاسترب", "الشبك", "الأكسيد", "العجينة", "الكيورينج"],
    fields: ["model", "problem", "holdQty"],
  },
  assembly: {
    key: "assembly",
    label: "قسم التجميع",
    shifts: ["A", "B", "C"],
    equipmentLabel: "الخط",
    equipmentOptions: ["1", "2", "3", "4"],
    fields: ["model", "goodQty", "defectQty", "problem", "holdQty"],
  },
  shipping: {
    key: "shipping",
    label: "قسم الشحن",
    shifts: ["A", "B", "C"],
    equipmentLabel: "الخط",
    equipmentOptions: ["1", "2"],
    fields: ["model", "defectQty"],
  },
  packaging: {
    key: "packaging",
    label: "قسم التغليف",
    shifts: ["A", "B", "C"],
    equipmentLabel: "الخط",
    equipmentOptions: ["1", "2"],
    fields: ["model", "defectQty"],
  },
};

export const DEPARTMENT_LIST: DepartmentConfig[] = [
  CHLORIDE_DEPARTMENTS.manufacturing,
  CHLORIDE_DEPARTMENTS.assembly,
  CHLORIDE_DEPARTMENTS.shipping,
  CHLORIDE_DEPARTMENTS.packaging,
];
