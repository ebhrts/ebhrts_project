import { useState } from "react";
import { useLocation } from "react-router-dom";
import "./timetable.css";

interface DaySchedule {
  day: string;
  periods: string[];
}

const classes = ["6th", "7th", "8th", "9th", "10th"];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const subjects = ["English", "Maths", "Science", "Social", "Telugu", "Hindi", "Games"];
const timings = ["9:00 - 9:45", "9:45 - 10:30", "10:30 - 11:15", "11:30 - 12:15", "12:15 - 1:00", "1:45 - 2:30", "2:30 - 3:15"];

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

function createAssigned(cls: string): DaySchedule[] {
  return createTable(cls).map(item => ({
    day: item.day,
    periods: item.periods.map(s => teachers[s] || "")
  }));
}

function getAssigned(cls: string): DaySchedule[] {
  const raw = localStorage.getItem("assigned-" + cls);
  return (raw ? JSON.parse(raw) : null) || createAssigned(cls);
}

function getSubstitutes(cls: string): DaySchedule[] {
  const raw = localStorage.getItem("substitute-" + cls);
  return (raw ? JSON.parse(raw) : null) ||
    days.map(day => ({ day, periods: Array(7).fill("") }));
}

function getTeacher(cls: string, d: number, p: number): string {
  const subject = getTable(cls)[d].periods[p];
  const assigned = getAssigned(cls)[d]?.periods[p] || teachers[subject];
  const substitute = getSubstitutes(cls)[d]?.periods[p];

  return substitute || assigned;
}

export default function TeacherTimetable() {
  const location = useLocation();
  const role = (localStorage.getItem("userRole") || "student").toLowerCase();
  const isTeacherRoute = location.pathname.startsWith("/teacher");
  const isAdmin = role === "admin" && !isTeacherRoute;
  const isTeacher = role === "teacher" || isTeacherRoute;
  const loginTeacher = localStorage.getItem("teacherName") || "Priya";

  const [selectedTeacher, setSelectedTeacher] = useState(loginTeacher);
  const [selectedClass, setSelectedClass] = useState("6th");
  const [day, setDay] = useState("Monday");
  const [period, setPeriod] = useState("1");
  const [substituteTeacher, setSubstituteTeacher] = useState("");
  const [refresh, setRefresh] = useState(0);

  const teacher = isAdmin ? selectedTeacher : loginTeacher;
  const d = days.indexOf(day);
  const p = Number(period) - 1;

  const selectedSubject = getTable(selectedClass)[d].periods[p];
  const absentTeacher = getTeacher(selectedClass, d, p);
  const currentSubstitute = getSubstitutes(selectedClass)[d]?.periods[p] || "";

  // Selected time lo free ga unna teachers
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

    setRefresh(refresh + 1);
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

    setRefresh(refresh + 1);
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
  const assignedClasses = new Set();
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
    return <div className="timetable-container"><h2>Access Denied</h2></div>;
  }

  return (
    <div className="timetable-container">
      <h2>My Teaching Timetable</h2>

      {isAdmin && (
        <>
          <p>Select Teacher</p>
          <select value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)}>
            {teacherNames.map(name => <option key={name}>{name}</option>)}
          </select>
        </>
      )}

      <div style={{ background: "linear-gradient(135deg, #312e81, #4f46e5)", color: "#ffffff", padding: "24px", borderRadius: "12px", marginTop: "12px" }}>
        <h2 style={{ margin: "0 0 6px", color: "#ffffff", fontSize: "20px", fontWeight: 700 }}>Your Teaching Timetable</h2>
        <p style={{ margin: "0 0 4px", color: "#e0e7ff", fontSize: "14px" }}>Teacher: {teacher}</p>
        <p style={{ margin: 0, color: "#c7d2fe", fontSize: "13px" }}>Check your classes, periods and timings for the week.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", margin: "20px 0" }}>
        <div style={{ padding: "16px 18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>{workingDays} Days</h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Working Days</p>
        </div>

        <div style={{ padding: "16px 18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>{totalPeriods}</h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Scheduled Periods</p>
        </div>

        <div style={{ padding: "16px 18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>{assignedClasses.size} Classes</h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Assigned Classes</p>
        </div>
      </div>

      <h3>Weekly Schedule</h3>

      <div style={{ overflowX: "auto" }}>
        <table border={1} cellPadding={10} style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th>Period / Timing</th>
              {days.map(day => <th key={day}>{day}</th>)}
            </tr>
          </thead>

          <tbody>
            {timings.map((time, periodIndex) => (
              <tr key={periodIndex}>
                <th>Period {periodIndex + 1}<br />{time}</th>

                {days.map((day, dayIndex) => {
                  const periods = getPeriods(dayIndex, periodIndex);

                  return (
                    <td key={day}>
                      {periods.length ? periods.map(item => (
                        <div key={item.cls} style={{ background: "#eeeaff", padding: "8px", margin: "3px", borderRadius: "5px" }}>
                          <b>{item.subject}</b>
                          <br />
                          {item.cls} Class
                        </div>
                      )) : <span style={{ color: "gray" }}>Free Period</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isAdmin && (
        <div style={{ marginTop: 25, padding: 15, border: "1px solid #ccc", borderRadius: 8 }}>
          <h3>Assign Substitute Teacher</h3>

          <p>Class</p>
          <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {classes.map(cls => <option key={cls}>{cls}</option>)}
          </select>

          <p>Day</p>
          <select value={day} onChange={e => setDay(e.target.value)}>
            {days.map(item => <option key={item}>{item}</option>)}
          </select>

          <p>Period</p>
          <select value={period} onChange={e => setPeriod(e.target.value)}>
            {timings.map((time, i) => (
              <option key={i} value={i + 1}>Period {i + 1} - {time}</option>
            ))}
          </select>

          <p>Subject: <b>{selectedSubject}</b></p>
          <p>Original / Absent Teacher: <b>{absentTeacher}</b></p>

          <p>Available Free Teachers</p>
          <select
            value={substituteTeacher}
            onChange={e => setSubstituteTeacher(e.target.value)}
          >
            <option value="">Select Free Teacher</option>
            {availableTeachers.map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <br /><br />
          <button onClick={assignSubstitute}>Assign Substitute</button>
          <button onClick={resetSubstitute}>Reset Substitute</button>

          {currentSubstitute && (
            <p style={{ color: "green" }}>
              Current Substitute: <b>{currentSubstitute}</b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}