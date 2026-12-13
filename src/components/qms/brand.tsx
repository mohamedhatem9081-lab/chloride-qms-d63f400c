import { BatteryCharging } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "brand-compact" : ""}`} dir="ltr">
      <span className="brand-symbol">
        <BatteryCharging size={25} strokeWidth={2.1} />
      </span>
      <div>
        <strong>
          CHLORIDE<span> QMS</span>
        </strong>
        <small>QUALITY MANAGEMENT SYSTEM</small>
      </div>
    </div>
  );
}
