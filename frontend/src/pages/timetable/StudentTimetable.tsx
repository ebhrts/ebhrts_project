import { useEffect, useMemo, useState } from "react";
import {
  getMyStudentTimetable,
  type ClassTimetableResponse,
} from "../../services/timetableApi";
import DownloadTimetableButton from "./DownloadTimetableButton";
import { downloadClassTimetablePdf } from "./timetableDownload";
import "./timetable.css";
import "./StudentTimetable.css";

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

export default function StudentTimetable() {
  const [timetable, setTimetable] = useState<ClassTimetableResponse | null>(null);
  const [viewMode, setViewMode] = useState<"weekly" | "daily">("weekly");
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadStudentSchedule = () => {
      getMyStudentTimetable()
        .then((data) => {
          if (!active) return;
          setTimetable(data);
          if (data.days && data.days.length > 0) {
            setSelectedDay((prev) =>
              data.days.some((d) => d.day === prev) ? prev : data.days[0].day
            );
          }
          setError("");
        })
        .catch((err) => {
          if (!active) return;
          setTimetable(null);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load your class timetable from the server."
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadStudentSchedule();
    const handleRefresh = () => loadStudentSchedule();
    window.addEventListener("focus", handleRefresh);
    window.addEventListener("timetable-updated", handleRefresh);

    return () => {
      active = false;
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("timetable-updated", handleRefresh);
    };
  }, []);

  const days = useMemo(() => timetable?.days || [], [timetable]);
  const timings = timetable?.timings || [
    "9:00 - 9:45",
    "9:45 - 10:30",
    "10:30 - 11:15",
    "11:30 - 12:15",
    "12:15 - 1:00",
    "1:45 - 2:30",
    "2:30 - 3:15",
  ];

  const hasAssignedSlots = useMemo(
    () =>
      days.some((dayRow) =>
        dayRow.periods.some((period) => Boolean(period.subject && period.subject.trim()))
      ),
    [days]
  );

  const selectedDayPeriods = useMemo(() => {
    const matched = days.find(
      (d) => d.day.toLowerCase() === selectedDay.toLowerCase()
    );
    return matched?.periods || [];
  }, [days, selectedDay]);

  return (
    <div
      className="student-timetable timetable-container"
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
      <div className="timetable-heading">
        <div>
          <h2>
            {timetable?.className
              ? `Class ${timetable.className} – Weekly Timetable`
              : "Class Timetable"}
          </h2>
          <p>
            Monday to Saturday | Academic Year{" "}
            {timetable?.academicYear || "—"}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {viewMode === "daily" && days.length > 0 && (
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
              {days.map((d) => (
                <option key={d.day} value={d.day}>
                  {d.day}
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
            disabled={loading || !timetable || !hasAssignedSlots}
            onClick={() => {
              if (timetable) {
                downloadClassTimetablePdf(timetable, { viewMode, selectedDay });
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

      <div className="timetable-info">
        <div>
          <span>My Class</span>
          <strong>{timetable?.className ? `Class ${timetable.className}` : "—"}</strong>
        </div>
        <div>
          <span>Short Break</span>
          <strong>{timetable?.shortBreak || "—"}</strong>
        </div>
        <div>
          <span>Lunch Break</span>
          <strong>{timetable?.lunchBreak || "—"}</strong>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
          Loading class timetable...
        </div>
      ) : !error && timetable && !hasAssignedSlots ? (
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
          No timetable has been created for Class {timetable.className} yet.
        </div>
      ) : timetable && viewMode === "weekly" ? (
        <div className="timetable-table-container">
          <table className="timetable-table">
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Day</th>
                {timings.map((time, i) => {
                  const pNum = i + 1;
                  const defTimes = DEFAULT_PERIOD_TIMES[pNum];
                  return (
                    <th key={pNum}>
                      <div>Period {pNum}</div>
                      <small>
                        {defTimes
                          ? `${formatTime12(defTimes.start)} – ${formatTime12(defTimes.end)}`
                          : time}
                      </small>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {days.map((row) => (
                <tr key={row.day}>
                  <th className="day-cell">{row.day}</th>
                  {row.periods.map((period) => (
                    <td key={period.periodNumber}>
                      {period.subject ? (
                        <>
                          <div className="subject-name">{period.subject}</div>
                          <div className="teacher-name">
                            {period.subject === "Free Period"
                              ? "No Teacher"
                              : period.effectiveTeacherName || "—"}
                          </div>
                          {(period.startTime || period.endTime) && (
                            <div style={{ fontSize: "11px", color: "#475569", marginTop: "3px" }}>
                              {formatTime12(period.startTime)} – {formatTime12(period.endTime)}
                            </div>
                          )}
                        </>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>Free Period</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : timetable ? (
        <div className="timetable-table-container">
          <table className="timetable-table">
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Day</th>
                <th>Period</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Subject</th>
                <th>Teacher</th>
              </tr>
            </thead>
            <tbody>
              {selectedDayPeriods.map((period) => {
                const defTimes = DEFAULT_PERIOD_TIMES[period.periodNumber];
                return (
                  <tr key={period.periodNumber}>
                    <th className="day-cell">{selectedDay}</th>
                    <td>Period {period.periodNumber}</td>
                    <td>{formatTime12(period.startTime || defTimes?.start)}</td>
                    <td>{formatTime12(period.endTime || defTimes?.end)}</td>
                    <td>
                      <strong>{period.subject || "Free Period"}</strong>
                    </td>
                    <td>
                      {period.subject === "Free Period"
                        ? "No Teacher"
                        : period.effectiveTeacherName || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
