
import { useEffect, useMemo, useState } from "react";
import {
  getStudentAttendanceHistory,
  type AttendanceRecord,
} from "../../services/attendanceService";
import { getAuthHeaders } from "../../services/authService";
import "./attendance.css";

const monthNames = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

interface StudentAttendanceProps {
  studentId?: number;
  studentName?: string;
  className?: string;
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function StudentAttendance({
  studentId,
  studentName,
  className,
}: StudentAttendanceProps) {
  const [resolvedStudentId, setResolvedStudentId] = useState<number | undefined>(
    studentId
  );
  const [resolvedStudentName, setResolvedStudentName] = useState<string>(
    studentName || ""
  );
  const [resolvedClassName, setResolvedClassName] = useState<string>(
    className || ""
  );
  const [profileLoading, setProfileLoading] = useState<boolean>(
    !(studentId && studentId > 0)
  );
  const [currentMonth, setCurrentMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  useEffect(() => {
    if (studentId && studentId > 0) {
      setResolvedStudentId(studentId);
      setResolvedStudentName(studentName || "");
      setResolvedClassName(className || "");
      setProfileLoading(false);
      return;
    }

    let active = true;
    setProfileLoading(true);
    setError("");

    fetch("http://localhost:8080/api/students/me", {
      headers: getAuthHeaders(),
    })
      .then(async (res) => {
        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          throw new Error(
            errBody?.message || `Failed to load student profile (${res.status})`
          );
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const id = Number(data?.id);
        if (Number.isFinite(id) && id > 0) {
          setResolvedStudentId(id);
          const fullName = `${data?.firstName ?? ""} ${data?.lastName ?? ""}`.trim();
          setResolvedStudentName(fullName);
          setResolvedClassName(data?.studentClass || "");
        } else {
          setResolvedStudentId(undefined);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setResolvedStudentId(undefined);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load student profile."
          );
        }
      })
      .finally(() => {
        if (active) {
          setProfileLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [studentId, studentName, className]);

  useEffect(() => {
    if (profileLoading) {
      return;
    }

    if (!resolvedStudentId || resolvedStudentId <= 0) {
      setRecords([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");

    getStudentAttendanceHistory(resolvedStudentId)
      .then((data) => {
        if (active) {
          setRecords(data);
          setSelectedDate(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load attendance."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [resolvedStudentId, profileLoading]);

  const monthlyRecords = useMemo(
    () =>
      records.filter((record) => {
        const date = record.attendanceDate;
        return date.startsWith(
          `${year}-${String(month + 1).padStart(2, "0")}`
        );
      }),
    [records, year, month]
  );

  const presentDays = monthlyRecords.filter(
    (record) => record.status === "PRESENT"
  ).length;

  const absentDays = monthlyRecords.filter(
    (record) => record.status === "ABSENT"
  ).length;

  const workingDays = presentDays + absentDays;

  const percentage =
    workingDays === 0
      ? 0
      : Number(((presentDays / workingDays) * 100).toFixed(2));

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
    setSelectedDate(null);
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
    setSelectedDate(null);
  };

  const getStatusForDate = (dateKey: string) =>
    monthlyRecords.find(
      (record) => record.attendanceDate === dateKey
    )?.status;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedRecord = selectedDate
    ? monthlyRecords.find(
        (record) => record.attendanceDate === selectedDate
      )
    : null;

  if (profileLoading) {
    return (
      <div className="student-attendance-page">
        <h1>Attendance</h1>
        <div className="attendance-loading">Loading attendance...</div>
      </div>
    );
  }

  if (!resolvedStudentId || resolvedStudentId <= 0) {
    return (
      <div className="student-attendance-page">
        <h1>Attendance</h1>
        <div className="attendance-loading">
          {error ||
            "Student ID is not available. Please connect the logged-in student's ID to this page."}
        </div>
      </div>
    );
  }

  return (
    <div className="student-attendance-page">
      <div className="student-attendance-header">
        <div>
          <h1>Attendance</h1>
          <p>Track your attendance and daily school records.</p>
        </div>

        <div className="student-attendance-profile">
          <div className="student-attendance-avatar">
            {resolvedStudentName?.charAt(0).toUpperCase() || "S"}
          </div>
          <div>
            <h3>{resolvedStudentName || "Student"}</h3>
            <span>{resolvedClassName || "—"}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="attendance-loading">
          Loading attendance...
        </div>
      ) : error ? (
        <div className="attendance-loading">{error}</div>
      ) : (
        <>
          <div className="student-attendance-cards">
            <div className="student-attendance-card percentage-card">
              <div className="attendance-card-icon">📊</div>
              <span>Attendance Percentage</span>
              <h2>{percentage}%</h2>
              <p>{percentage >= 75 ? "Good attendance!" : "Attendance is low"}</p>
            </div>

            <div className="student-attendance-card present-card">
              <div className="attendance-card-icon">✅</div>
              <span>Present Days</span>
              <h2>{presentDays}</h2>
              <p>Days attended</p>
            </div>

            <div className="student-attendance-card absent-card">
              <div className="attendance-card-icon">❌</div>
              <span>Absent Days</span>
              <h2>{absentDays}</h2>
              <p>Days missed</p>
            </div>

            <div className="student-attendance-card total-card">
              <div className="attendance-card-icon">📅</div>
              <span>Working Days</span>
              <h2>{workingDays}</h2>
              <p>Recorded school days</p>
            </div>
          </div>

          <div className="student-attendance-progress-panel">
            <div className="attendance-progress-header">
              <div>
                <h3>Attendance Progress</h3>
                <p>Attendance summary for this month</p>
              </div>
              <span
                className={`attendance-percentage-badge ${
                  percentage < 75 ? "low-attendance-badge" : ""
                }`}
              >
                {percentage}%
              </span>
            </div>

            <div className="attendance-progress-bar">
              <div
                className={`attendance-progress-fill ${
                  percentage < 75 ? "low-attendance-fill" : ""
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="attendance-progress-labels">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="student-attendance-calendar-card">
            <div className="attendance-calendar-header">
              <div>
                <h3>Attendance Calendar</h3>
                <p>Select a date to view its attendance</p>
              </div>

              <div className="attendance-calendar-navigation">
                <button onClick={goToPreviousMonth} aria-label="Previous month">
                  ‹
                </button>
                <span>{monthNames[month]} {year}</span>
                <button onClick={goToNextMonth} aria-label="Next month">
                  ›
                </button>
              </div>
            </div>

            <div className="attendance-calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div className="attendance-calendar-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {calendarCells.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      className="attendance-calendar-empty"
                      key={`empty-${index}`}
                    />
                  );
                }

                const dateKey = formatDateKey(
                  new Date(year, month, day)
                );
                const status = getStatusForDate(dateKey);
                const isSunday = new Date(year, month, day).getDay() === 0;
                const isSelected = selectedDate === dateKey;

                let dayClass = "attendance-calendar-day";

                if (status === "PRESENT") {
                  dayClass += " calendar-present";
                } else if (status === "ABSENT") {
                  dayClass += " calendar-absent";
                } else if (isSunday) {
                  dayClass += " calendar-sunday";
                } else {
                  dayClass += " calendar-unmarked";
                }

                if (isSelected) dayClass += " calendar-selected";

                return (
                  <button
                    type="button"
                    key={dateKey}
                    className={dayClass}
                    onClick={() => setSelectedDate(dateKey)}
                  >
                    <span className="calendar-day-number">{day}</span>
                    {status && (
                      <span className="calendar-day-status">
                        {status === "PRESENT" ? "Present" : "Absent"}
                      </span>
                    )}
                    {!status && isSunday && (
                      <span className="calendar-day-status">Sunday</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="attendance-calendar-legend">
              <div><span className="legend-dot legend-present" />Present</div>
              <div><span className="legend-dot legend-absent" />Absent</div>
              <div><span className="legend-dot legend-unmarked" />Not Marked</div>
              <div><span className="legend-dot legend-sunday" />Sunday</div>
            </div>

            {selectedDate && (
              <div className="attendance-selected-date-panel">
                <h4>Selected Date Details</h4>
                <p>
                  {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
                    "en-IN",
                    {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }
                  )}
                </p>

                {selectedRecord ? (
                  <span
                    className={`attendance-status ${
                      selectedRecord.status === "PRESENT"
                        ? "status-present"
                        : "status-absent"
                    }`}
                  >
                    {selectedRecord.status}
                  </span>
                ) : (
                  <span className="attendance-status status-unmarked">
                    No attendance recorded
                  </span>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <div className="student-attendance-footer">
        <p>Attendance records are displayed for the selected month.</p>
      </div>
    </div>
  );
}