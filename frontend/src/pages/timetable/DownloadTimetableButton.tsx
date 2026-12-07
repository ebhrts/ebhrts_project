import { Download } from "lucide-react";

interface DownloadTimetableButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

/**
 * Consistent Download button used across Admin, Student, and Teacher timetable views.
 */
export default function DownloadTimetableButton({
  onClick,
  disabled = false,
  label = "Download PDF",
}: DownloadTimetableButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "8px 14px",
        borderRadius: "8px",
        border: "none",
        background: "#4f46e5",
        color: "#ffffff",
        fontSize: "13px",
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <Download size={15} />
      {label}
    </button>
  );
}
