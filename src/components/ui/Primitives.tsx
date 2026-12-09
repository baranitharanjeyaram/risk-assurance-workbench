import React from "react";

export function SectionHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E1E5E8]">
      <div>
        <h2 className="text-xl font-semibold text-[#0A2540] tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-[#687786] mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  subtitle,
  rightSlot,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-[#E1E5E8] rounded-md ${className}`}>
      {(title || rightSlot) && (
        <div className="px-4 py-3 border-b border-[#E1E5E8] flex flex-wrap items-center justify-between gap-3">
          <div>
            {title && <h3 className="text-sm font-semibold text-[#0A2540]">{title}</h3>}
            {subtitle && <p className="text-xs text-[#687786] mt-0.5">{subtitle}</p>}
          </div>
          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  );
}

export function StatusBadge({ label }: { label: string }) {
  const lower = label.toLowerCase();
  let cls = "bg-[#F4F1EC] text-[#1D2935] border-[#E1E5E8]";

  if (
    lower === "effective" ||
    lower === "pass" ||
    lower === "passed" ||
    lower === "sufficient" ||
    lower === "approved" ||
    lower === "closed" ||
    lower === "recommend closure"
  ) {
    cls = "bg-emerald-50 text-emerald-900 border-emerald-300";
  } else if (
    lower.includes("observations") ||
    lower === "partially effective" ||
    lower === "partial" ||
    lower === "submitted for review" ||
    lower === "in progress" ||
    lower === "ready for retest" ||
    lower === "implemented - pending retest" ||
    lower === "retesting" ||
    lower === "remediation planned" ||
    lower === "pending retest" ||
    lower === "medium"
  ) {
    cls = "bg-amber-50 text-amber-900 border-amber-300";
  } else if (
    lower === "ineffective" ||
    lower === "fail" ||
    lower === "failed" ||
    lower === "insufficient" ||
    lower === "inconsistent" ||
    lower === "missing" ||
    lower === "critical" ||
    lower === "material weakness" ||
    lower === "systemic control weakness" ||
    lower.includes("blocked")
  ) {
    cls = "bg-rose-50 text-rose-900 border-rose-300";
  } else if (
    lower === "unable to conclude" ||
    lower === "insufficient evidence" ||
    lower === "requires further validation" ||
    lower === "high" ||
    lower === "significant deficiency" ||
    lower.includes("changes requested")
  ) {
    cls = "bg-orange-50 text-orange-900 border-orange-300";
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap shrink-0 ${cls}`}
    >
      {label}
    </span>
  );
}

export function AlertBox({
  type,
  title,
  items,
}: {
  type: "blocker" | "warning" | "info";
  title: string;
  items: string[];
}) {
  if (items.length === 0) return null;
  const styles =
    type === "blocker"
      ? "bg-rose-50 border-rose-300 text-rose-950"
      : type === "warning"
      ? "bg-amber-50 border-amber-300 text-amber-950"
      : "bg-slate-50 border-[#173C5B]/30 text-[#0A2540]";

  return (
    <div className={`border rounded-md p-3 text-xs ${styles}`}>
      <div className="font-semibold mb-1">{title}</div>
      <ul className="list-disc pl-4 space-y-0.5">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
