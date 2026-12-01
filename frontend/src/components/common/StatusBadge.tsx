import React from "react";
import type { ApplicationStatus, DocumentVerificationStatus } from "../../types/admission";
import type { StudentStatus } from "../../types/student";

export type BadgeStatus = ApplicationStatus | StudentStatus | DocumentVerificationStatus | string;

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: "sm" | "md";
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "md",
  className = "",
}) => {
  const getBadgeStyle = (statusVal: string): { bg: string; text: string; dot: string; border: string } => {
    switch (statusVal) {
      case "Approved":
      case "Active":
      case "Verified":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          text: "#047857",
          dot: "#10b981",
          border: "#a7f3d0",
        };
      case "Pending":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          text: "#b45309",
          dot: "#f59e0b",
          border: "#fde68a",
        };
      case "Under Review":
        return {
          bg: "bg-blue-50 text-blue-700 border-blue-200",
          text: "#1d4ed8",
          dot: "#3b82f6",
          border: "#bfdbfe",
        };
      case "Documents Verified":
        return {
          bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
          text: "#4338ca",
          dot: "#6366f1",
          border: "#c7d2fe",
        };
      case "Correction Required":
        return {
          bg: "bg-orange-50 text-orange-700 border-orange-200",
          text: "#c2410c",
          dot: "#f97316",
          border: "#fed7aa",
        };
      case "Rejected":
      case "Suspended":
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200",
          text: "#be123c",
          dot: "#f43f5e",
          border: "#fecdd3",
        };
      case "Draft":
      case "Inactive":
      case "Graduated":
      default:
        return {
          bg: "bg-slate-50 text-slate-700 border-slate-200",
          text: "#475569",
          dot: "#94a3b8",
          border: "#e2e8f0",
        };
    }
  };

  const style = getBadgeStyle(status);

  return (
    <span
      className={`status-badge status-badge-${size} ${className}`}
      style={{
        backgroundColor: `${style.border}33`,
        color: style.text,
        border: `1px solid ${style.border}`,
      }}
    >
      <span
        className="status-badge-dot"
        style={{ backgroundColor: style.dot }}
      />
      {status}
    </span>
  );
};

export default StatusBadge;
