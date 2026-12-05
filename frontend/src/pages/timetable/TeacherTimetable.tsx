import { useState } from "react";
import { useLocation } from "react-router-dom";
import "./timetable.css";

interface DaySchedule {
  day: string;
  periods: string[];
}

const classes = ["6th", "7th", "8th", "9th", "10th"];

const days = [
  "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday"
];

const subjects = [
  "English", "Maths", "Science", "Social",
  "Telugu", "Hindi", "Games"
];

const timings = [
  "9:00 - 9:45",
  "9:45 - 10:30",
  "10:30 - 11:15",
  "11:30 - 12:15",
  "12:15 - 1:00",
  "1:45 - 2:30",
  "2:30 - 3:15"
];

const teachers: Record<string, string> = {
  English: "Priya",
  Maths: "Ramesh",
  Science: "Kumar",
  Physics: "Kumar",
  Biology: "Kumar",
  Social: "Ravi",
  Telugu: "Suresh",
  Hindi: "Lakshmi",
  Games: "Sports Teacher"
};

const teacherNames = [...new Set(Object.values(teachers))];

function createTable(cls: string): DaySchedule[] {
  const index = classes.indexOf(cls);

  return days.map((day, d) => ({
    day,
    periods: subjects.map((_, p) => {
      const s = subjects[(p + index + d) % 7];

      return s === "Science" && ["9th", "10th"].includes(cls)
        ? d % 2 === 0 ? "Physics" : "Biology"
        : s;
    })
  }));
}

function getTable(cls: string): DaySchedule[] {
  const raw = localStorage.getItem("timetable-" + cls);
  return (raw ? JSON.parse(raw) : null) || createTable(cls);
}

function getAssigned(cls: string): DaySchedule[] {
  const raw = localStorage.getItem("assigned-" + cls);

  return (raw ? JSON.parse(raw) : null) ||
    createTable(cls).map(row => ({
      day: row.day,
      periods: row.periods.map(s => teachers[s] || "")
    }));
}

function getSubstitutes(cls: string): DaySchedule[] {
  const raw = localStorage.getItem("substitute-" + cls);

  return (raw ? JSON.parse(raw) : null) ||
    days.map(day => ({
      day,
      periods: Array(7).fill("")
    }));
}

function getTeacher(cls: string, d: number, p: number): string {
  const subject = getTable(cls)[d].periods[p];
  const assigned = getAssigned(cls)[d]?.periods[p] || teachers[subject];
  const substitute = getSubstitutes(cls)[d]?.periods[p];

  return substitute || assigned;
}

export default function TeacherTimetable() {
  const location = useLocation();

  const role = (
    localStorage.getItem("userRole") || "student"
  ).toLowerCase();

  const isTeacherRoute = location.pathname.startsWith("/teacher");
  const isAdmin = role === "admin" && !isTeacherRoute;
  const isTeacher = role === "teacher" || isTeacherRoute;

  const loginTeacher = localStorage.getItem("teacherName") || "Priya";

  const [selectedTeacher, setSelectedTeacher] = useState(loginTeacher);
  const [selectedClass, setSelectedClass] = useState("6th");
  const [day, setDay] = useState("Monday");
  const [period, setPeriod] = useState("1");
  const [substituteTeacher, setSubstituteTeacher] = useState("");
  const [, setRefresh] = useState(0);

  const teacher = isAdmin ? selectedTeacher : loginTeacher;
  const d = days.indexOf(day);
  const p = Number(period) - 1;

  const selectedSubject = getTable(selectedClass)[d].periods[p];
  const absentTeacher = getTeacher(selectedClass, d, p);
  const currentSubstitute =
    getSubstitutes(selectedClass)[d]?.periods[p] || "";

  const availableTeachers = teacherNames.filter(name => {
    if (name === absentTeacher) return false;

    return !classes.some(cls => {
      if (cls === selectedClass) return false;
      return getTeacher(cls, d, p) === name;
    });
  });

  function assignSubstitute() {
    if (!substituteTeacher) {
      alert("Please select a free teacher!");
      return;
    }

    if (!availableTeachers.includes(substituteTeacher)) {
      alert("This teacher is not free at this time!");
      return;
    }

    const substitutes = getSubstitutes(selectedClass);
    substitutes[d].periods[p] = substituteTeacher;

    localStorage.setItem(
      "substitute-" + selectedClass,
      JSON.stringify(substitutes)
    );

    setRefresh(v => v + 1);
    setSubstituteTeacher("");
    alert("Substitute Teacher Assigned Successfully!");
  }

  function resetSubstitute() {
    if (!currentSubstitute) {
      alert("No substitute assigned for this period!");
      return;
    }

    const substitutes = getSubstitutes(selectedClass);
    substitutes[d].periods[p] = "";

    localStorage.setItem(
      "substitute-" + selectedClass,
      JSON.stringify(substitutes)
    );

    setRefresh(v => v + 1);
    alert("Original Teacher Restored!");
  }

  function getPeriods(dayIndex: number, periodIndex: number) {
    return classes.flatMap(cls => {
      const subject = getTable(cls)[dayIndex].periods[periodIndex];
      const assignedTeacher = getTeacher(cls, dayIndex, periodIndex);

      return assignedTeacher === teacher
        ? [{ cls, subject }]
        : [];
    });
  }

  let totalPeriods = 0;
  const assignedClasses = new Set<string>();
  let workingDays = 0;

  days.forEach((_, dayIndex) => {
    let hasClass = false;

    timings.forEach((_, periodIndex) => {
      const periods = getPeriods(dayIndex, periodIndex);

      if (periods.length) {
        totalPeriods++;
        hasClass = true;
        periods.forEach(item => assignedClasses.add(item.cls));
      }
    });

    if (hasClass) workingDays++;
  });

  if (!isAdmin && !isTeacher) {
    return (
      <div className="timetable-container">
        <h2>Access Denied</h2>
      </div>
    );
  }

  const selectStyle = {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#ffffff"
  };

  const labelStyle = {
    fontSize: "13px",
    fontWeight: 600,
    color: "#334155"
  };

  const cardStyle = {
    padding: "16px 18px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px"
  };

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
        boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)"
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
          marginBottom: "20px"
        }}
      >
        <div>
          <h2 style={{
            margin: "0 0 4px",
            fontSize: "22px",
            fontWeight: 700,
            color: "#0f172a"
          }}>
            Teacher Timetable
          </h2>

          <p style={{
            margin: 0,
            fontSize: "14px",
            color: "#64748b"
          }}>
            Weekly Teaching Schedule • Monday to Saturday | Academic Year 2026-2027
          </p>
        </div>

        {isAdmin && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "10px"
          }}>
            <label style={labelStyle}>Select Teacher:</label>

            <select
              value={selectedTeacher}
              onChange={e => setSelectedTeacher(e.target.value)}
              style={selectStyle}
            >
              {teacherNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Information */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "12px",
        marginBottom: "18px",
        padding: "12px 16px",
        background: "#f8fafc",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        fontSize: "13px",
        color: "#475569"
      }}>
        <span>
          <strong style={{ color: "#0f172a" }}>Teacher:</strong> {teacher}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Short Break:</strong> 11:15 AM - 11:30 AM
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Lunch Break:</strong> 1:00 PM - 1:45 PM
        </span>
      </div>

      {/* Summary Cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: "14px",
        marginBottom: "20px"
      }}>
        <div style={cardStyle}>
          <h3 style={{
            margin: "0 0 4px",
            fontSize: "20px",
            color: "#4f46e5"
          }}>
            {workingDays} Days
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            Working Days
          </p>
        </div>

        <div style={cardStyle}>
          <h3 style={{
            margin: "0 0 4px",
            fontSize: "20px",
            color: "#4f46e5"
          }}>
            {totalPeriods}
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            Scheduled Periods
          </p>
        </div>

        <div style={cardStyle}>
          <h3 style={{
            margin: "0 0 4px",
            fontSize: "20px",
            color: "#4f46e5"
          }}>
            {assignedClasses.size} Classes
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            Assigned Classes
          </p>
        </div>
      </div>

      {/* Weekly Schedule */}
      <h3 style={{
        margin: "0 0 12px",
        fontSize: "16px",
        fontWeight: 700,
        color: "#0f172a"
      }}>
        Weekly Schedule
      </h3>

      <div style={{ overflowX: "auto" }}>
        <table style={{
          width: "100%",
          borderCollapse: "collapse",
          border: "1px solid #e2e8f0",
          fontSize: "13px"
        }}>
          <thead>
            <tr style={{ background: "#312e81", color: "#ffffff" }}>
              <th style={{
                padding: "12px",
                border: "1px solid #3730a3",
                textAlign: "left"
              }}>
                Period / Timing
              </th>

              {days.map(day => (
                <th key={day} style={{
                  padding: "12px",
                  border: "1px solid #3730a3",
                  textAlign: "center"
                }}>
                  {day}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {timings.map((time, periodIndex) => (
              <tr key={periodIndex}>
                <th style={{
                  padding: "10px",
                  background: "#eef2ff",
                  color: "#312e81",
                  border: "1px solid #e2e8f0",
                  textAlign: "left",
                  fontWeight: 600
                }}>
                  <div>Period {periodIndex + 1}</div>
                  <div style={{ fontSize: "11px", fontWeight: 400 }}>
                    {time}
                  </div>
                </th>

                {days.map((day, dayIndex) => {
                  const periods = getPeriods(dayIndex, periodIndex);

                  return (
                    <td key={day} style={{
                      padding: "10px",
                      border: "1px solid #e2e8f0",
                      textAlign: "center",
                      background: "#ffffff"
                    }}>
                      {periods.length ? periods.map(item => (
                        <div key={item.cls} style={{
                          background: "#eef2ff",
                          padding: "8px",
                          margin: "3px",
                          borderRadius: "6px",
                          color: "#312e81"
                        }}>
                          <b>{item.subject}</b>
                          <br />
                          {item.cls} Class
                        </div>
                      )) : (
                        <span style={{ color: "#64748b" }}>
                          Free Period
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Admin Controls */}
      {isAdmin && (
        <div style={{
          marginTop: "24px",
          padding: "20px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px"
        }}>
          <h3 style={{
            margin: "0 0 16px",
            fontSize: "16px",
            fontWeight: 700,
            color: "#0f172a"
          }}>
            Assign Substitute Teacher
          </h3>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "14px",
            marginBottom: "16px"
          }}>
            <div>
              <label style={labelStyle}>Class</label>
              <select
                value={selectedClass}
                onChange={e => setSelectedClass(e.target.value)}
                style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
              >
                {classes.map(cls => (
                  <option key={cls}>{cls}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Day</label>
              <select
                value={day}
                onChange={e => setDay(e.target.value)}
                style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
              >
                {days.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Period</label>
              <select
                value={period}
                onChange={e => setPeriod(e.target.value)}
                style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
              >
                {timings.map((time, i) => (
                  <option key={i} value={i + 1}>
                    Period {i + 1} - {time}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Available Free Teachers</label>
              <select
                value={substituteTeacher}
                onChange={e => setSubstituteTeacher(e.target.value)}
                style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
              >
                <option value="">Select Free Teacher</option>
                {availableTeachers.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{
            marginBottom: "16px",
            fontSize: "13px",
            color: "#475569"
          }}>
            <p>Subject: <b>{selectedSubject}</b></p>
            <p>Original / Absent Teacher: <b>{absentTeacher}</b></p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              onClick={assignSubstitute}
              style={{
                padding: "9px 16px",
                borderRadius: "8px",
                border: "none",
                background: "#4f46e5",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              Assign Substitute
            </button>

            <button
              type="button"
              onClick={resetSubstitute}
              style={{
                padding: "9px 16px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#0f172a",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              Reset Substitute
            </button>
          </div>

          {currentSubstitute && (
            <p style={{ color: "#16a34a", fontSize: "13px" }}>
              Current Substitute: <b>{currentSubstitute}</b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}