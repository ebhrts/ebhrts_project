import { useEffect, useMemo, useState } from "react";
import {
  getMyTeacherTimetable,
  type TeacherPeriod,
  type TeacherScheduleResponse,
} from "../../services/timetableApi";
import DownloadTimetableButton from "./DownloadTimetableButton";
import { downloadTeacherTimetablePdf } from "./timetableDownload";
import "./timetable.css";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DEFAULT_PERIOD_TIMES: Record<number, { start: string; end: string }> = {
  1: { start: "09:00", end: "09:45" },
  2: { start: "09:45", end: "10:30" },
  3: { start: "10:30", end: "11:15" },
  4: { start: "11:30", end: "12:15" },
  5: { start: "12:15", end: "13:00" },
  6: { start: "13:45", end: "14:30" },
  7: { start: "14:30", end: "15:15" },
};

function formatTime12(hhmm: string | undefined): string {
  if (!hhmm || !hhmm.includes(":")) return hhmm || "—";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function TeacherTimetable() {
  const [schedule, setSchedule] = useState<TeacherScheduleResponse | null>(null);
  const [viewMode, setViewMode] = useState<"weekly" | "daily">("weekly");
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadSchedule = () => {
      getMyTeacherTimetable()
        .then((data) => {
          if (!active) return;
          setSchedule(data);
          setError("");
        })
        .catch((err) => {
          if (!active) return;
          setSchedule(null);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load your personal timetable from the server."
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadSchedule();
    const handleFocus = () => loadSchedule();
    window.addEventListener("focus", handleFocus);
    window.addEventListener("timetable-updated", handleFocus);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("timetable-updated", handleFocus);
    };
  }, []);

  const timings = schedule?.timings || [
    "9:00 - 9:45",
    "9:45 - 10:30",
    "10:30 - 11:15",
    "11:30 - 12:15",
    "12:15 - 1:00",
    "1:45 - 2:30",
    "2:30 - 3:15",
  ];

  const periods = useMemo(() => schedule?.periods || [], [schedule]);

  const dailyPeriods = useMemo(
    () =>
      periods.filter(
        (item) => item.dayOfWeek.toLowerCase() === selectedDay.toLowerCase()
      ),
    [periods, selectedDay]
  );

  const getSlotTimes = (item: TeacherPeriod) => {
    const fallback = DEFAULT_PERIOD_TIMES[item.periodNumber];
    const start = item.startTime ? formatTime12(item.startTime) : fallback ? formatTime12(fallback.start) : "—";
    const end = item.endTime ? formatTime12(item.endTime) : fallback ? formatTime12(fallback.end) : "—";
    return { start, end };
  };

  const getPeriods = (dayName: string, periodNum: number) =>
    periods.filter(
      (item) =>
        item.dayOfWeek.toLowerCase() === dayName.toLowerCase() &&
        item.periodNumber === periodNum
    );

  return (
    <div
      className="timetable-container"
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "24px",
        boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: 700, color: "#0f172a" }}>
            {schedule?.teacherName
              ? `${schedule.teacherName} – Weekly Timetable`
              : "My Teaching Timetable"}
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>
            Personal Teaching Schedule • Monday to Saturday | Academic Year{" "}
            {schedule?.academicYear || "—"}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {viewMode === "daily" && (
            <select
              aria-label="Select Day"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              style={{
                padding: "8px 12px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                background: "#ffffff",
                fontSize: "13px",
              }}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}

          <div
            style={{
              display: "inline-flex",
              background: "#f1f5f9",
              padding: "4px",
              borderRadius: "8px",
              gap: "4px",
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode("weekly")}
              style={{
                padding: "7px 14px",
                borderRadius: "6px",
                border: "none",
                background: viewMode === "weekly" ? "#312e81" : "transparent",
                color: viewMode === "weekly" ? "#ffffff" : "#475569",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Weekly View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("daily")}
              style={{
                padding: "7px 14px",
                borderRadius: "6px",
                border: "none",
                background: viewMode === "daily" ? "#312e81" : "transparent",
                color: viewMode === "daily" ? "#ffffff" : "#475569",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Daily View
            </button>
          </div>

          <DownloadTimetableButton
            disabled={
              loading ||
              !schedule ||
              periods.length === 0 ||
              (viewMode === "daily" && dailyPeriods.length === 0)
            }
            onClick={() => {
              if (schedule) {
                downloadTeacherTimetablePdf(schedule, { viewMode, selectedDay });
              }
            }}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            borderRadius: "8px",
            background: "#fff1f2",
            border: "1px solid #fecdd3",
            color: "#be123c",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Break Information */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
          padding: "12px 16px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          fontSize: "13px",
          color: "#475569",
        }}
      >
        <span>
          <strong style={{ color: "#0f172a" }}>Teacher:</strong>{" "}
          {schedule?.teacherName || "—"}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Short Break:</strong>{" "}
          {schedule?.shortBreak || "—"}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Lunch Break:</strong>{" "}
          {schedule?.lunchBreak || "—"}
        </span>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <div style={{ padding: "16px 18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>
            {schedule?.workingDays ?? 0} Days
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Working Days</p>
        </div>

        <div style={{ padding: "16px 18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>
            {schedule?.totalPeriods ?? 0}
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Assigned Periods</p>
        </div>

        <div style={{ padding: "16px 18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>
            {schedule?.assignedClassCount ?? 0} Classes
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Classes Handled</p>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
          Loading your timetable...
        </div>
      ) : !error && periods.length === 0 ? (
        <div
          style={{
            padding: "32px",
            textAlign: "center",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            color: "#64748b",
            fontSize: "14px",
          }}
        >
          No timetable has been assigned to you yet. Please check with the school administrator.
        </div>
      ) : viewMode === "weekly" ? (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              border: "1px solid #e2e8f0",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr style={{ background: "#312e81", color: "#ffffff" }}>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "left" }}>
                  Period / Time
                </th>
                {DAYS.map((d) => (
                  <th
                    key={d}
                    style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timings.map((time, periodIndex) => {
                const periodNum = periodIndex + 1;
                const defTimes = DEFAULT_PERIOD_TIMES[periodNum];
                return (
                  <tr key={periodNum}>
                    <th
                      style={{
                        padding: "10px",
                        background: "#eef2ff",
                        color: "#312e81",
                        border: "1px solid #e2e8f0",
                        textAlign: "left",
                        fontWeight: 600,
                      }}
                    >
                      <div>Period {periodNum}</div>
                      <div style={{ fontSize: "11px", fontWeight: 400 }}>
                        {defTimes
                          ? `${formatTime12(defTimes.start)} – ${formatTime12(defTimes.end)}`
                          : time}
                      </div>
                    </th>

                    {DAYS.map((dayName) => {
                      const matching = getPeriods(dayName, periodNum);
                      return (
                        <td
                          key={dayName}
                          style={{
                            padding: "10px",
                            border: "1px solid #e2e8f0",
                            textAlign: "center",
                            background: "#ffffff",
                          }}
                        >
                          {matching.length > 0 ? (
                            matching.map((item) => {
                              const times = getSlotTimes(item);
                              return (
                                <div
                                  key={`${item.className}-${item.periodNumber}`}
                                  style={{
                                    background: "#eef2ff",
                                    padding: "8px",
                                    margin: "2px",
                                    borderRadius: "6px",
                                    color: "#312e81",
                                  }}
                                >
                                  <div style={{ fontWeight: 700 }}>{item.subject}</div>
                                  <div style={{ fontSize: "12px", marginTop: "2px" }}>
                                    Class {item.className}
                                  </div>
                                  <div style={{ fontSize: "11px", color: "#475569", marginTop: "2px" }}>
                                    {times.start} – {times.end}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <span style={{ color: "#94a3b8", fontSize: "12px" }}>Free Period</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : dailyPeriods.length === 0 ? (
        <div
          style={{
            padding: "28px",
            textAlign: "center",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            color: "#64748b",
            fontSize: "14px",
          }}
        >
          No classes scheduled for you on {selectedDay}.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              border: "1px solid #e2e8f0",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr style={{ background: "#312e81", color: "#ffffff" }}>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "left" }}>Day</th>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}>Period</th>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}>Start Time</th>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}>End Time</th>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}>Class</th>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}>Subject</th>
              </tr>
            </thead>
            <tbody>
              {dailyPeriods.map((item) => {
                const times = getSlotTimes(item);
                return (
                  <tr key={`${item.dayOfWeek}-${item.periodNumber}-${item.className}`}>
                    <th
                      style={{
                        padding: "10px 12px",
                        background: "#eef2ff",
                        color: "#312e81",
                        border: "1px solid #e2e8f0",
                        textAlign: "left",
                      }}
                    >
                      {item.dayOfWeek}
                    </th>
                    <td style={{ padding: "10px 12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                      Period {item.periodNumber}
                    </td>
                    <td style={{ padding: "10px 12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                      {times.start}
                    </td>
                    <td style={{ padding: "10px 12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                      {times.end}
                    </td>
                    <td style={{ padding: "10px 12px", border: "1px solid #e2e8f0", textAlign: "center", fontWeight: 700 }}>
                      {item.className}
                    </td>
                    <td style={{ padding: "10px 12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                      {item.subject}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
