import React from "react";
import { STATUS_COLORS, type OutreachStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const styles =
    STATUS_COLORS[status as OutreachStatus] ?? STATUS_COLORS.New;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles.badge
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} />
      {status}
    </span>
  );
}

export function FictionalBadge() {
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-800"
      title="Seeded fictional Indian business example for demonstration"
    >
      Fictional Example
    </span>
  );
}
