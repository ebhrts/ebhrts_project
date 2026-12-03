import { useState } from "react";
import { useLocation } from "react-router-dom";
import "./timetable.css";

interface DaySchedule {
  day: string;
  periods: string[];
}

const classes = ["6th", "7th", "8th", "9th", "10th"];

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

const subjects = [
  "English",
  "Maths",
  "Science",
  "Social",
  "Telugu",
  "Hindi",
  "Games"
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

function createTable(cls: string): DaySchedule[] {
  const n = classes.indexOf(cls);

  return days.map((day, d) => ({
    day,
    periods: subjects.map((_, p) => {
      const i = (p + n + d) % 7;

      return i === 2 && n >= 3
        ? d % 2 === 0
          ? "Physics"
          : "Biology"
        : subjects[i];
    })
  }));
}

const emptySubs = (): DaySchedule[] =>
  days.map(day => ({
    day,
    periods: Array(7).fill("")
  }));

function read(key: string, cls: string, fallback: () => DaySchedule[]): DaySchedule[] {
  const raw = localStorage.getItem(key + cls);
  return (raw ? JSON.parse(raw) : null) || fallback();
}

function getTable(cls: string): DaySchedule[] {
  return read("timetable-", cls, () => createTable(cls));
}

function getAssigned(cls: string): DaySchedule[] {
  return read("assigned-", cls, () =>
    createTable(cls).map(row => ({
      day: row.day,
      periods: row.periods.map(s => teachers[s] || "")
    }))
  );
}

function getSubs(cls: string): DaySchedule[] {
  return read("substitute-", cls, emptySubs);
}

export default function StudentTimetable() {
  const location = useLocation();
  const role = (
    localStorage.getItem("userRole") || "student"
  ).toLowerCase();

  const isAdmin =
    (role === "admin" && !location.pathname.startsWith("/student")) ||
    location.pathname.startsWith("/admin");

  const storedClass = localStorage.getItem("studentClass") ?? "";

  const studentClass = classes.includes(storedClass)
    ? storedClass
    : "6th";

  const [cls, setCls] = useState(studentClass);

  const [table, setTable] = useState(() =>
    getTable(studentClass)
  );

  const [assigned, setAssigned] = useState(() =>
    getAssigned(studentClass)
  );

  const [subs, setSubs] = useState(() =>
    getSubs(studentClass)
  );

  const [day, setDay] = useState("Monday");
  const [p1, setP1] = useState("1");
  const [p2, setP2] = useState("2");
  const [subject, setSubject] = useState("English");

  function changeClass(value: string) {
    setCls(value);
    setTable(getTable(value));
    setAssigned(getAssigned(value));
    setSubs(getSubs(value));
  }

  function save(t: DaySchedule[], a: DaySchedule[], s: DaySchedule[]) {
    setTable(t);
    setAssigned(a);
    setSubs(s);

    localStorage.setItem(
      "timetable-" + cls,
      JSON.stringify(t)
    );

    localStorage.setItem(
      "assigned-" + cls,
      JSON.stringify(a)
    );

    localStorage.setItem(
      "substitute-" + cls,
      JSON.stringify(s)
    );
  }

  function teacherAt(className: string, d: number, p: number) {
    const sub = getSubs(className)[d]?.periods[p];

    return (
      sub ||
      getAssigned(className)[d]?.periods[p] ||
      teachers[getTable(className)[d]?.periods[p]]
    );
  }

  function conflict(d: number, p: number, teacher: string, ignoredClass = cls) {
    return classes.some(c =>
      c !== ignoredClass &&
      teacherAt(c, d, p) === teacher
    );
  }

  function updatePeriod() {
    const d = days.indexOf(day);
    const p = Number(p1) - 1;
    const teacher = teachers[subject];

    if (conflict(d, p, teacher)) {
      alert(teacher + " already has a class at this time!");
      return;
    }

    const t = JSON.parse(JSON.stringify(table));
    const a = JSON.parse(JSON.stringify(assigned));
    const s = JSON.parse(JSON.stringify(subs));

    t[d].periods[p] = subject;
    a[d].periods[p] = teacher;
    s[d].periods[p] = "";

    save(t, a, s);

    alert("Timetable updated!");
  }

  function swapPeriods() {
    const d = days.indexOf(day);
    const x = Number(p1) - 1;
    const y = Number(p2) - 1;

    if (x === y) {
      alert("Select two different periods!");
      return;
    }

    const teacher1 =
      subs[d].periods[x] || assigned[d].periods[x];

    const teacher2 =
      subs[d].periods[y] || assigned[d].periods[y];

    if (
      conflict(d, x, teacher2) ||
      conflict(d, y, teacher1)
    ) {
      alert("Teacher conflict! Swap not possible.");
      return;
    }

    const t = JSON.parse(JSON.stringify(table));
    const a = JSON.parse(JSON.stringify(assigned));
    const s = JSON.parse(JSON.stringify(subs));

    [t[d].periods[x], t[d].periods[y]] =
      [t[d].periods[y], t[d].periods[x]];

    [a[d].periods[x], a[d].periods[y]] =
      [a[d].periods[y], a[d].periods[x]];

    [s[d].periods[x], s[d].periods[y]] =
      [s[d].periods[y], s[d].periods[x]];

    save(t, a, s);

    alert("Periods swapped!");
  }

  function resetTable() {
    if (!window.confirm("Reset this class timetable?")) {
      return;
    }

    localStorage.removeItem("timetable-" + cls);
    localStorage.removeItem("assigned-" + cls);
    localStorage.removeItem("substitute-" + cls);

    const newTable = createTable(cls);

    const newAssigned = newTable.map(row => ({
      day: row.day,
      periods: row.periods.map(s => teachers[s] || "")
    }));

    const newSubs = emptySubs();

    setTable(newTable);
    setAssigned(newAssigned);
    setSubs(newSubs);
  }

  const classSubjects = ["9th", "10th"].includes(cls)
    ? [
        "English",
        "Maths",
        "Physics",
        "Biology",
        "Social",
        "Telugu",
        "Hindi",
        "Games"
      ]
    : subjects;

  return (
    <div className="timetable-container" style={{ maxWidth: "1100px", margin: "0 auto", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: 700, color: "#0f172a" }}>Student Timetable</h2>
          <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>
            Annual Timetable • Monday to Saturday | Academic Year 2026-2027
          </p>
        </div>

        {isAdmin && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Select Class:</label>
            <select
              value={cls}
              onChange={e => changeClass(e.target.value)}
              style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px", background: "#ffffff" }}
            >
              {classes.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "18px", padding: "12px 16px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", fontSize: "13px", color: "#475569" }}>
        <span><strong style={{ color: "#0f172a" }}>Class:</strong> {cls}</span>
        <span>•</span>
        <span><strong style={{ color: "#0f172a" }}>Short Break:</strong> 11:15 AM - 11:30 AM</span>
        <span>•</span>
        <span><strong style={{ color: "#0f172a" }}>Lunch Break:</strong> 1:00 PM - 1:45 PM</span>
      </div>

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

              {timings.map((time, i) => (
                <th key={i} style={{ padding: "10px 12px", border: "1px solid #3730a3", textAlign: "center" }}>
                  <div>Period {i + 1}</div>
                  <div style={{ fontSize: "11px", fontWeight: 400, opacity: 0.85 }}>{time}</div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {table.map((row, d) => (
              <tr key={row.day}>
                <th style={{ padding: "12px", background: "#eef2ff", color: "#312e81", border: "1px solid #e2e8f0", textAlign: "left", fontWeight: 600 }}>{row.day}</th>

                {row.periods.map((s, p) => (
                  <td key={p} style={{ padding: "10px", border: "1px solid #e2e8f0", textAlign: "center", background: "#ffffff" }}>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{s}</div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                      {subs[d].periods[p] || assigned[d].periods[p]}
                    </div>
                    {subs[d].periods[p] && (
                      <div style={{ fontSize: "11px", color: "#4f46e5", fontWeight: 600 }}>(Substitute)</div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isAdmin && (
        <div
          style={{
            marginTop: "24px",
            padding: "20px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
          }}
        >
          <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>Admin Controls</h3>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px", marginBottom: "16px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Day</label>
              <select
                value={day}
                onChange={e => setDay(e.target.value)}
                style={{ padding: "9px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#ffffff", fontSize: "14px" }}
              >
                {days.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Period</label>
              <select
                value={p1}
                onChange={e => setP1(e.target.value)}
                style={{ padding: "9px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#ffffff", fontSize: "14px" }}
              >
                {timings.map((_, i) => (
                  <option key={i} value={i + 1}>
                    Period {i + 1}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Subject</label>
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                style={{ padding: "9px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#ffffff", fontSize: "14px" }}
              >
                {classSubjects.map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Swap With Period</label>
              <select
                value={p2}
                onChange={e => setP2(e.target.value)}
                style={{ padding: "9px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#ffffff", fontSize: "14px" }}
              >
                {timings.map((_, i) => (
                  <option key={i} value={i + 1}>
                    Period {i + 1}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              onClick={updatePeriod}
              style={{ padding: "9px 16px", borderRadius: "8px", border: "none", background: "#4f46e5", color: "#ffffff", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
            >
              Update Period
            </button>
            <button
              type="button"
              onClick={swapPeriods}
              style={{ padding: "9px 16px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#ffffff", color: "#0f172a", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
            >
              Swap Periods
            </button>
            <button
              type="button"
              onClick={resetTable}
              style={{ padding: "9px 16px", borderRadius: "8px", border: "1px solid #fecdd3", background: "#fff1f2", color: "#e11d48", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
            >
              Reset Timetable
            </button>
          </div>
        </div>
      )}
    </div>
  );
}