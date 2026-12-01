
import { useState } from "react";
import { ClipboardCheck, Users, TrendingUp, Search } from "lucide-react";
import "./TeacherModulePages.css";

const students = [
  { id: 1, rollNo: "701", name: "Aarav Kumar", attendance: 96 },
  { id: 2, rollNo: "702", name: "Sravya Reddy", attendance: 92 },
  { id: 3, rollNo: "703", name: "Rahul Sharma", attendance: 88 },
  { id: 4, rollNo: "704", name: "Ananya Rao", attendance: 98 },
  { id: 5, rollNo: "705", name: "Kiran Kumar", attendance: 85 },
  { id: 6, rollNo: "706", name: "Pooja Lakshmi", attendance: 94 },
  { id: 7, rollNo: "707", name: "Vamsi Krishna", attendance: 78 },
  { id: 8, rollNo: "708", name: "Divya Sri", attendance: 90 },
  { id: 9, rollNo: "709", name: "Sai Teja", attendance: 82 },
  { id: 10, rollNo: "710", name: "Harika Reddy", attendance: 97 },
];

export default function AttendanceManagement() {
  const [search, setSearch] = useState("");

  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.rollNo}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const average = Math.round(
    students.reduce((total, student) => total + student.attendance, 0) /
      students.length
  );

  const getStatus = (percentage: number) => {
    if (percentage >= 90) return "Excellent";
    if (percentage >= 75) return "Good";
    return "Needs Attention";
  };

  return (
    <div className="teacher-module-page">
      <div className="module-header">
        <div>
          <h1>Attendance Management</h1>
          <p>View student attendance records and summaries</p>
        </div>
        <span className="module-sample-badge">Sample data</span>
      </div>

      <section className="module-banner">
        <div>
          <span>TEACHER WORKSPACE</span>
          <h2>Class 7th A Attendance</h2>
          <p>Sample attendance overview for your students.</p>
        </div>
        <ClipboardCheck size={45} />
      </section>

      <section className="module-stats">
        <div className="module-stat-card">
          <Users />
          <div>
            <span>Students Listed</span>
            <strong>{students.length}</strong>
          </div>
        </div>

        <div className="module-stat-card">
          <TrendingUp />
          <div>
            <span>Average Attendance</span>
            <strong>{average}%</strong>
          </div>
        </div>

        <div className="module-stat-card">
          <ClipboardCheck />
          <div>
            <span>Excellent Attendance</span>
            <strong>
              {students.filter((student) => student.attendance >= 90).length}
            </strong>
          </div>
        </div>
      </section>

      <section className="module-panel">
        <div className="module-panel-heading">
          <div>
            <h2>Student Attendance Records</h2>
            <p>Attendance percentage by student</p>
          </div>

          <div className="module-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or roll number"
            />
          </div>
        </div>

        <div className="module-table-scroll">
          <table className="module-table">
            <thead>
              <tr>
                <th>Roll No.</th>
                <th>Student Name</th>
                <th>Attendance</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.id}>
                  <td>{student.rollNo}</td>
                  <td className="module-student-name">{student.name}</td>
                  <td>
                    <div className="module-progress-cell">
                      <strong>{student.attendance}%</strong>
                      <div className="module-progress">
                        <div
                          style={{ width: `${student.attendance}%` }}
                          className={
                            student.attendance >= 90
                              ? "progress-high"
                              : student.attendance >= 75
                                ? "progress-medium"
                                : "progress-low"
                          }
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`module-status ${
                        student.attendance >= 90
                          ? "status-success"
                          : student.attendance >= 75
                            ? "status-warning"
                            : "status-danger"
                      }`}
                    >
                      {getStatus(student.attendance)}
                    </span>
                  </td>
                </tr>
              ))}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={4} className="module-empty">
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="module-note">
          Sample attendance values only. Actual attendance recording and
          calculations will be handled by the assigned team member.
        </p>
      </section>
    </div>
  );
}
