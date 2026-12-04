import type { ReactNode } from "react";
export default function StatCard({
  label,
  value,
  delta,
  icon,
  tone = "green",
}: {
  label: string;
  value: string;
  delta: string;
  icon: ReactNode;
  tone?: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon ${tone}`}>{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        <span className="delta">{delta}</span>
        <span>vs. last season</span>
      </div>
    </div>
  );
}
