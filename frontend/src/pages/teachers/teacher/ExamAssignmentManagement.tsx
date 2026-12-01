
import {
  ClipboardList,
  CalendarDays,
  FileText,
  Award,
} from "lucide-react";
import "./TeacherModulePages.css";

const assessments = [
  {
    id: 1,
    title: "Mathematics Monthly Test",
    type: "Examination",
    subject: "Mathematics",
    className: "7th A",
    date: "05 December 2026",
    totalMarks: 50,
    status: "Upcoming",
  },
  {
    id: 2,
    title: "Algebra Assignment",
    type: "Assignment",
    subject: "Mathematics",
    className: "7th A",
    date: "03 December 2026",
    totalMarks: 20,
    status: "Active",
  },
  {
    id: 3,
    title: "Geometry Unit Test",
    type: "Examination",
    subject: "Mathematics",
    className: "7th A",
    date: "25 November 2026",
    totalMarks: 40,
    status: "Completed",
  },
];

const studentMarks = [
  { id: 1, rollNo: "701", name: "Aarav Kumar", marks: 45 },
  { id: 2, rollNo: "702", name: "Sravya Reddy", marks: 42 },
  { id: 3, rollNo: "703", name: "Rahul Sharma", marks: 36 },
  { id: 4, rollNo: "704", name: "Ananya Rao", marks: 48 },
  { id: 5, rollNo: "705", name: "Kiran Kumar", marks: 32 },
];

export default function ExamAssignmentManagement() {
  const upcomingCount = assessments.filter(
    (item) => item.status === "Upcoming"
  ).length;

  const activeCount = assessments.filter(
    (item) => item.status === "Active"
  ).length;

  const completedCount = assessments.filter(
    (item) => item.status === "Completed"
  ).length;

  return (
    <div className="teacher-module-page">
      <div className="module-header">
        <div>
          <h1>Exam / Assignment Management</h1>
          <p>View examinations, assignments and assessment details</p>
        </div>
        <span className="module-sample-badge">Sample data</span>
      </div>

      <section className="module-banner">
        <div>
          <span>ACADEMIC ASSESSMENTS</span>
          <h2>Exams & Assignments</h2>
          <p>Sample assessment overview for Mathematics - 7th A.</p>
        </div>
        <ClipboardList size={45} />
      </section>

      <section className="module-stats">
        <div className="module-stat-card">
          <CalendarDays />
          <div>
            <span>Upcoming Exams</span>
            <strong>{upcomingCount}</strong>
          </div>
        </div>

        <div className="module-stat-card">
          <FileText />
          <div>
            <span>Active Assignments</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="module-stat-card">
          <Award />
          <div>
            <span>Completed Assessments</span>
            <strong>{completedCount}</strong>
          </div>
        </div>
      </section>

      <section className="module-panel">
        <div className="module-panel-heading">
          <div>
            <h2>Examinations & Assignments</h2>
            <p>Sample assessment schedule</p>
          </div>
        </div>

        <div className="module-table-scroll">
          <table className="module-table">
            <thead>
              <tr>
                <th>Assessment</th>
                <th>Type</th>
                <th>Class</th>
                <th>Date</th>
                <th>Total Marks</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {assessments.map((item) => (
                <tr key={item.id}>
                  <td className="module-student-name">{item.title}</td>
                  <td>{item.type}</td>
                  <td>{item.className}</td>
                  <td>{item.date}</td>
                  <td>{item.totalMarks}</td>
                  <td>
                    <span
                      className={`module-status ${
                        item.status === "Completed"
                          ? "status-success"
                          : item.status === "Active"
                            ? "status-warning"
                            : "status-info"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="module-panel module-marks-panel">
        <div className="module-panel-heading">
          <div>
            <h2>Sample Student Marks</h2>
            <p>Geometry Unit Test - Total 50 marks</p>
          </div>
          <span className="module-sample-badge">Demo results</span>
        </div>

        <div className="module-table-scroll">
          <table className="module-table">
            <thead>
              <tr>
                <th>Roll No.</th>
                <th>Student Name</th>
                <th>Marks Obtained</th>
                <th>Result</th>
              </tr>
            </thead>

            <tbody>
              {studentMarks.map((student) => (
                <tr key={student.id}>
                  <td>{student.rollNo}</td>
                  <td className="module-student-name">{student.name}</td>
                  <td>{student.marks} / 50</td>
                  <td>
                    <span
                      className={`module-status ${
                        student.marks >= 20
                          ? "status-success"
                          : "status-danger"
                      }`}
                    >
                      {student.marks >= 20 ? "Pass" : "Needs Improvement"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="module-note">
          Assessment schedules and marks are sample values. Exam creation,
          assignment submission and mark entry will be implemented by the
          assigned team member.
        </p>
      </section>
    </div>
  );
}
