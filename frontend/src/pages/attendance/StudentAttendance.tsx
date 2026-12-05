
import { useEffect, useState } from "react";
//import "./attendance.css";
import "./attendance.css";

import { getStudentAttendance } from "../../services/attendanceService";
import type { AttendanceData } from "../../types/attendance";

const monthNames = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function StudentAttendance() {
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 10, 1));
  const [attendance, setAttendance] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

    useEffect(() => {
    let active = true;

    getStudentAttendance(monthKey)
        .then((data) => {
        if (active) {
            setAttendance(data);
            setSelectedDate(null);
        }
        })
        .catch(() => {
        if (active) setAttendance(null);
        })
        .finally(() => {
        if (active) setLoading(false);
        });

    return () => {
        active = false;
    };
    }, [monthKey]);

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const getStatusForDate = (dateKey: string) => {
    if (!attendance) return undefined;

    return attendance.records.find((record) => {
      const parsedDate = new Date(record.date);

      if (isNaN(parsedDate.getTime())) return false;

      return formatDateKey(parsedDate) === dateKey;
    })?.status;
  };

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedRecord = selectedDate
    ? attendance?.records.find((record) => {
        const parsedDate = new Date(record.date);
        return (
          !isNaN(parsedDate.getTime()) &&
          formatDateKey(parsedDate) === selectedDate
        );
      })
    : null;

  const student = attendance?.student;

  return (
    <div className="student-attendance-page">

      {/* Header */}
      <div className="student-attendance-header">
        <div>
          <h1>Attendance</h1>
          <p>Track your attendance and daily school records.</p>
        </div>

        {student && (
          <div className="student-attendance-profile">
            <div className="student-attendance-avatar">
              {student.name ? student.name.charAt(0).toUpperCase() : "S"}
            </div>
            <div>
              <h3>{student.name || "Student"}</h3>
              <span>{student.className || "—"}</span>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="attendance-loading">Loading attendance...</div>
      ) : attendance ? (
        <>
          {/* Summary cards */}
          <div className="student-attendance-cards">

            <div className="student-attendance-card percentage-card">
              <div className="attendance-card-icon">📊</div>
              <span>Attendance Percentage</span>
              <h2>{attendance.summary.percentage}%</h2>
              <p>
                {attendance.summary.percentage >= 75
                  ? "Good attendance!"
                  : "Attendance is low"}
              </p>
            </div>

            <div className="student-attendance-card present-card">
              <div className="attendance-card-icon">✅</div>
              <span>Present Days</span>
              <h2>{attendance.summary.presentDays}</h2>
              <p>Days attended</p>
            </div>

            <div className="student-attendance-card absent-card">
              <div className="attendance-card-icon">❌</div>
              <span>Absent Days</span>
              <h2>{attendance.summary.absentDays}</h2>
              <p>Days missed</p>
            </div>

            <div className="student-attendance-card total-card">
              <div className="attendance-card-icon">📅</div>
              <span>Working Days</span>
              <h2>{attendance.summary.workingDays}</h2>
              <p>Total school days</p>
            </div>

          </div>

          {/* Progress */}
          <div className="student-attendance-progress-panel">
            <div className="attendance-progress-header">
              <div>
                <h3>Attendance Progress</h3>
                <p>Attendance summary for this month</p>
              </div>

              <span
                className={`attendance-percentage-badge ${
                  attendance.summary.percentage < 75
                    ? "low-attendance-badge"
                    : ""
                }`}
              >
                {attendance.summary.percentage}%
              </span>
            </div>

            <div className="attendance-progress-bar">
              <div
                className={`attendance-progress-fill ${
                  attendance.summary.percentage < 75
                    ? "low-attendance-fill"
                    : ""
                }`}
                style={{
                  width: `${attendance.summary.percentage}%`,
                }}
              />
            </div>

            <div className="attendance-progress-labels">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Calendar */}
          <div className="student-attendance-calendar-card">

            <div className="attendance-calendar-header">
              <div>
                <h3>Attendance Calendar</h3>
                <p>Select a date to view its attendance</p>
              </div>

              <div className="attendance-calendar-navigation">
                <button
                  onClick={goToPreviousMonth}
                  aria-label="Previous month"
                >
                  ‹
                </button>

                <span>
                  {monthNames[month]} {year}
                </span>

                <button
                  onClick={goToNextMonth}
                  aria-label="Next month"
                >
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

                const date = new Date(year, month, day);
                const dateKey = formatDateKey(date);
                const status = getStatusForDate(dateKey);
                const isSunday = date.getDay() === 0;
                const isSelected = selectedDate === dateKey;

                let className = "attendance-calendar-day";

                if (status === "Present") {
                  className += " calendar-present";
                } else if (status === "Absent") {
                  className += " calendar-absent";
                } else if (isSunday) {
                  className += " calendar-sunday";
                } else {
                  className += " calendar-unmarked";
                }

                if (isSelected) className += " calendar-selected";

                return (
                  <button
                    type="button"
                    key={dateKey}
                    className={className}
                    onClick={() => setSelectedDate(dateKey)}
                    title={
                      status
                        ? `${day}: ${status}`
                        : isSunday
                          ? `${day}: Sunday`
                          : `${day}: Not marked`
                    }
                  >
                    <span className="calendar-day-number">{day}</span>

                    {status && (
                      <span className="calendar-day-status">
                        {status}
                      </span>
                    )}

                    {!status && isSunday && (
                      <span className="calendar-day-status">
                        Sunday
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="attendance-calendar-legend">
              <div>
                <span className="legend-dot legend-present" />
                Present
              </div>
              <div>
                <span className="legend-dot legend-absent" />
                Absent
              </div>
              <div>
                <span className="legend-dot legend-unmarked" />
                Not Marked
              </div>
              <div>
                <span className="legend-dot legend-sunday" />
                Sunday
              </div>
            </div>

            {/* Selected Date */}
            {selectedDate && (
              <div className="attendance-selected-date-panel">
                <h4>Selected Date Details</h4>
                <p>
                  {new Date(
                    `${selectedDate}T00:00:00`
                  ).toLocaleDateString("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>

                {selectedRecord ? (
                  <span
                    className={`attendance-status ${
                      selectedRecord.status === "Present"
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
      ) : (
        <div className="attendance-loading">
          Unable to load attendance data.
        </div>
      )}

      <div className="student-attendance-footer">
        <p>Attendance records are displayed for the selected month.</p>
      </div>

    </div>
  );
}
