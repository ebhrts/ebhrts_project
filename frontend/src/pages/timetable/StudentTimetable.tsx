
import { useState } from "react";
import "../timetable/StudentTimetable.css";

const classes = ["6th", "7th", "8th", "9th", "10th"];

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const timings = [
  "9:00 - 9:45",
  "9:45 - 10:30",
  "10:30 - 11:15",
  "11:30 - 12:15",
  "12:15 - 1:00",
  "1:45 - 2:30",
  "2:30 - 3:15"
];

type Period = {
  subject: string;
  teacher: string;
};

type Timetable = Period[][];

const classData: Record<string, Timetable> = {
  "6th": [
    [
      { subject: "English", teacher: "Priya" },
      { subject: "Maths", teacher: "Ramesh" },
      { subject: "Science", teacher: "Kumar" },
      { subject: "Social", teacher: "Ravi" },
      { subject: "Telugu", teacher: "Suresh" },
      { subject: "Hindi", teacher: "Lakshmi" },
      { subject: "Games", teacher: "Sports Teacher" }
    ],
    [
      { subject: "Maths", teacher: "Ramesh" },
      { subject: "Science", teacher: "Kumar" },
      { subject: "English", teacher: "Priya" },
      { subject: "Telugu", teacher: "Suresh" },
      { subject: "Social", teacher: "Ravi" },
      { subject: "Games", teacher: "Sports Teacher" },
      { subject: "Hindi", teacher: "Lakshmi" }
    ],
    [
      { subject: "Science", teacher: "Kumar" },
      { subject: "English", teacher: "Priya" },
      { subject: "Maths", teacher: "Ramesh" },
      { subject: "Hindi", teacher: "Lakshmi" },
      { subject: "Telugu", teacher: "Suresh" },
      { subject: "Social", teacher: "Ravi" },
      { subject: "Games", teacher: "Sports Teacher" }
    ],
    [
      { subject: "Social", teacher: "Ravi" },
      { subject: "Telugu", teacher: "Suresh" },
      { subject: "Hindi", teacher: "Lakshmi" },
      { subject: "Maths", teacher: "Ramesh" },
      { subject: "English", teacher: "Priya" },
      { subject: "Science", teacher: "Kumar" },
      { subject: "Games", teacher: "Sports Teacher" }
    ],
    [
      { subject: "Hindi", teacher: "Lakshmi" },
      { subject: "Social", teacher: "Ravi" },
      { subject: "Telugu", teacher: "Suresh" },
      { subject: "Science", teacher: "Kumar" },
      { subject: "Maths", teacher: "Ramesh" },
      { subject: "Games", teacher: "Sports Teacher" },
      { subject: "English", teacher: "Priya" }
    ],
    [
      { subject: "Games", teacher: "Sports Teacher" },
      { subject: "Maths", teacher: "Ramesh" },
      { subject: "English", teacher: "Priya" },
      { subject: "Science", teacher: "Kumar" },
      { subject: "Social", teacher: "Ravi" },
      { subject: "Hindi", teacher: "Lakshmi" },
      { subject: "Telugu", teacher: "Suresh" }
    ]
  ]
};

// Create different fake timetable data for each class
function createClassData(className: string): Timetable {
  const base = classData["6th"];
  const classIndex = classes.indexOf(className);

  return base.map((row, dayIndex) => {
    const shift = (classIndex + dayIndex) % row.length;

    return row.map((_, periodIndex) => {
      return { ...row[(periodIndex + shift) % row.length] };
    });
  });
}

const allClassData: Record<string, Timetable> = {
  "6th": createClassData("6th"),
  "7th": createClassData("7th"),
  "8th": createClassData("8th"),
  "9th": createClassData("9th"),
  "10th": createClassData("10th")
};

export default function StudentTimetable() {
  const isAdmin = localStorage.getItem("userRole") === "admin";
  const studentClass = localStorage.getItem("studentClass") || "6th";

  const [selectedClass, setSelectedClass] = useState(
    isAdmin ? "6th" : studentClass
  );

  const [table, setTable] = useState<Timetable>(
    allClassData[isAdmin ? "6th" : studentClass] || allClassData["6th"]
  );

  const [day, setDay] = useState("Monday");
  const [period, setPeriod] = useState("0");
  const [newSubject, setNewSubject] = useState("English");
  const [firstPeriod, setFirstPeriod] = useState("0");
  const [secondPeriod, setSecondPeriod] = useState("1");

  function changeClass(className: string) {
    setSelectedClass(className);
    setTable(allClassData[className]);
  }

  function saveTable(updated: Timetable) {
    setTable(updated);
    allClassData[selectedClass] = updated;
  }

  function updatePeriod() {
    const updated = table.map(row => row.map(p => ({ ...p })));
    const subjectTeachers: Record<string, string> = {
      English: "Priya",
      Maths: "Ramesh",
      Science: "Kumar",
      Social: "Ravi",
      Telugu: "Suresh",
      Hindi: "Lakshmi",
      Games: "Sports Teacher"
    };

    updated[days.indexOf(day)][Number(period)] = {
      subject: newSubject,
      teacher: subjectTeachers[newSubject]
    };

    saveTable(updated);
    alert("Timetable updated!");
  }

  function swapPeriods() {
    if (firstPeriod === secondPeriod) {
      alert("Select two different periods");
      return;
    }

    const updated = table.map(row => row.map(p => ({ ...p })));
    const dayIndex = days.indexOf(day);

    const temp = updated[dayIndex][Number(firstPeriod)];
    updated[dayIndex][Number(firstPeriod)] =
      updated[dayIndex][Number(secondPeriod)];
    updated[dayIndex][Number(secondPeriod)] = temp;

    saveTable(updated);
    alert("Periods swapped!");
  }

  function resetTimetable() {
    if (!window.confirm("Reset selected class timetable?")) return;

    const defaultTable = createClassData(selectedClass);
    allClassData[selectedClass] = defaultTable;
    setTable(defaultTable);
  }

  return (
    <div className="student-timetable">
      <div className="timetable-heading">
        <div>
          <h2>Weekly Timetable</h2>
          <p>Academic Year 2026 - 2027</p>
        </div>

        <div className="class-selector">
          <label>Select Class</label>
          <select
            value={selectedClass}
            disabled={!isAdmin}
            onChange={e => changeClass(e.target.value)}
          >
            {classes.map(cls => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="timetable-info">
        <div><span>CLASS</span><strong>{selectedClass}</strong></div>
        <div><span>WORKING DAYS</span><strong>Monday - Saturday</strong></div>
        <div><span>PERIODS</span><strong>7 Periods</strong></div>
      </div>

      <div className="timetable-table-container">
        <table>
          <thead>
            <tr>
              <th>Day</th>
              {timings.map((time, i) => (
                <th key={i}>
                  Period {i + 1}
                  <small>{time}</small>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {days.map((dayName, dayIndex) => (
              <tr key={dayName}>
                <th className="day-cell">{dayName}</th>
                {table[dayIndex].map((item, periodIndex) => (
                  <td key={periodIndex}>
                    <div className="subject-name">{item.subject}</div>
                    <div className="teacher-name">{item.teacher}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="break-info">
        <div>
          <strong>Short Break</strong>
          <span>11:15 AM - 11:30 AM</span>
        </div>
        <div>
          <strong>Lunch Break</strong>
          <span>1:00 PM - 1:45 PM</span>
        </div>
      </div>

      {isAdmin && (
        <div className="admin-panel">
          <h3>Admin Timetable Controls</h3>

          <div className="admin-control">
            <h4>Update Period</h4>
            <select value={day} onChange={e => setDay(e.target.value)}>
              {days.map(d => <option key={d}>{d}</option>)}
            </select>
            <select value={period} onChange={e => setPeriod(e.target.value)}>
              {timings.map((_, i) => (
                <option key={i} value={i}>Period {i + 1}</option>
              ))}
            </select>
            <select
              value={newSubject}
              onChange={e => setNewSubject(e.target.value)}
            >
              {["English", "Maths", "Science", "Social", "Telugu", "Hindi", "Games"].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button onClick={updatePeriod}>Update</button>
          </div>

          <div className="admin-control">
            <h4>Swap Periods</h4>
            <select value={day} onChange={e => setDay(e.target.value)}>
              {days.map(d => <option key={d}>{d}</option>)}
            </select>
            <select
              value={firstPeriod}
              onChange={e => setFirstPeriod(e.target.value)}
            >
              {timings.map((_, i) => (
                <option key={i} value={i}>Period {i + 1}</option>
              ))}
            </select>
            <select
              value={secondPeriod}
              onChange={e => setSecondPeriod(e.target.value)}
            >
              {timings.map((_, i) => (
                <option key={i} value={i}>Period {i + 1}</option>
              ))}
            </select>
            <button onClick={swapPeriods}>Swap</button>
          </div>

          <button className="reset-button" onClick={resetTimetable}>
            Reset Timetable
          </button>
        </div>
      )}
    </div>
  );
}
