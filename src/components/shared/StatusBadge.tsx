import { clsx } from "clsx";

type StatusType =
  | "completed"
  | "in-progress"
  | "pending"
  | "high"
  | "med"
  | "low";

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  className?: string;
}

const statusStyles: Record<StatusType, string> = {
  completed: "bg-[#ECFDF5] text-[#10B981] border-[#A7F3D0]",
  "in-progress": "bg-[#EFF6FF] text-[#3B82F6] border-[#93C5FD]",
  pending: "bg-[#FFFBEB] text-[#F59E0B] border-[#FCD34D]",
  high: "bg-[#EF4444] text-white border-[#EF4444]",
  med: "bg-[#F59E0B] text-white border-[#F59E0B]",
  low: "bg-[#10B981] text-white border-[#10B981]",
};

const defaultLabels: Record<StatusType, string> = {
  completed: "Completed",
  "in-progress": "In Progress",
  pending: "Pending",
  high: "HIGH",
  med: "MED",
  low: "LOW",
};

export default function StatusBadge({
  status,
  label,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border tracking-wide",
        statusStyles[status],
        className
      )}
    >
      {label || defaultLabels[status]}
    </span>
  );
}
