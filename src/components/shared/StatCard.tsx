"use client";

import { clsx } from "clsx";

interface StatCardProps {
  label: string;
  value: string | number;
  trend?: { direction: "up" | "down"; value: string };
  icon?: React.ReactNode;
  variant?: "light" | "dark";
  className?: string;
}

export default function StatCard({
  label,
  value,
  trend,
  icon,
  variant = "light",
  className,
}: StatCardProps) {
  return (
    <div
      className={clsx(
        "relative rounded-2xl p-5 overflow-hidden transition-all",
        variant === "light" &&
          "bg-white border border-slate-100 shadow-lg sparkline-up",
        variant === "dark" &&
          "bg-[#152A20] border border-emerald-900/40 shadow-lg",
        className
      )}
    >
      {/* Icon */}
      {icon && (
        <div className="absolute top-4 right-4 opacity-60">{icon}</div>
      )}

      {/* Label */}
      <p
        className={clsx(
          "text-sm font-semibold mb-2",
          variant === "light" ? "text-slate-500" : "text-emerald-300/70"
        )}
      >
        {label}
      </p>

      {/* Value */}
      <p
        className={clsx(
          "text-3xl font-extrabold tracking-tight mb-1",
          variant === "light" ? "text-[#0F172A]" : "text-white"
        )}
      >
        {value}
      </p>

      {/* Trend */}
      {trend && (
        <div className="flex items-center gap-1 mt-1">
          <span
            className={clsx(
              "text-xs font-bold flex items-center gap-0.5",
              trend.direction === "up" ? "text-emerald-500" : "text-rose-500"
            )}
          >
            {trend.direction === "up" ? "↗" : "↘"} {trend.value}
          </span>
        </div>
      )}
    </div>
  );
}
