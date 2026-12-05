
import { useEffect, useState } from "react";
import { getAuthHeaders } from "../../services/authService";
import "./exams.css";

type SubjectMark = {
  subject: string;
  marks: number;
  maxMarks: number;
};

type ExamResult = {
  examName: string;
  date: string;
  subjects: SubjectMark[];
};

function getGrade(percentage: number) {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  if (percentage >= 35) return "E";
  return "F";
}

function StudentExamResults() {
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [selectedExam, setSelectedExam] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8080/api/exams/student", {
      headers: {
        ...getAuthHeaders(),
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setExamResults(data);
      })
      .catch(() => {
        // Backend not connected yet
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="student-exam-results">
        <div className="student-result-header">
          <div>
            <h1>My Exam Results</h1>
            <p>View your examination marks and academic performance.</p>
          </div>
        </div>
        <div
          className="student-result-select-panel"
          style={{ textAlign: "center", padding: "48px 24px", color: "#64748b" }}
        >
          <p style={{ margin: 0 }}>Loading exam results...</p>
        </div>
      </div>
    );
  }

  if (examResults.length === 0) {
    return (
      <div className="student-exam-results">
        <div className="student-result-header">
          <div>
            <h1>My Exam Results</h1>
            <p>View your examination marks and academic performance.</p>
          </div>
        </div>
        <div
          className="student-result-select-panel"
          style={{ textAlign: "center", padding: "48px 24px", color: "#64748b" }}
        >
          <p style={{ margin: 0, fontWeight: 600, color: "#0f172a", marginBottom: "4px" }}>
            No exam results available yet
          </p>
          <p style={{ margin: 0, fontSize: "14px" }}>
            Your examination marks will appear here once published.
          </p>
        </div>
      </div>
    );
  }

  const currentResult = examResults[selectedExam] ?? examResults[0];

  const total = currentResult.subjects.reduce(
    (sum, subject) => sum + subject.marks,
    0
  );

  const maxTotal = currentResult.subjects.reduce(
    (sum, subject) => sum + subject.maxMarks,
    0
  );

  const percentage = (total / maxTotal) * 100;

  const passed = currentResult.subjects.every(
    (subject) => subject.marks >= subject.maxMarks * 0.35
  );

  const subjectResults = currentResult.subjects;

  return (
    <div className="student-exam-results">
      <div className="student-result-header">
        <div>
          <h1>My Exam Results</h1>
          <p>View your examination marks and academic performance.</p>
        </div>
      </div>

      <div className="student-result-select-panel">
        <label htmlFor="student-exam-select">Select Examination</label>
        <select
          id="student-exam-select"
          value={selectedExam}
          onChange={(e) => setSelectedExam(Number(e.target.value))}
        >
          {examResults.map((exam, index) => (
            <option key={exam.examName} value={index}>
              {exam.examName}
            </option>
          ))}
        </select>
      </div>

      <div className="student-result-summary">
        <div className="student-result-card">
          <span>Total Marks</span>
          <h2>
            {total} <small>/ {maxTotal}</small>
          </h2>
        </div>

        <div className="student-result-card">
          <span>Percentage</span>
          <h2>{percentage.toFixed(2)}%</h2>
        </div>

        <div className="student-result-card">
          <span>Grade</span>
          <h2>{getGrade(percentage)}</h2>
        </div>

        <div className="student-result-card">
          <span>Result</span>
          <h2 className={passed ? "student-pass" : "student-fail"}>
            {passed ? "PASS" : "FAIL"}
          </h2>
        </div>
      </div>

      <div className="student-result-panel">
        <div className="student-result-panel-heading">
          <div>
            <h2>{currentResult.examName}</h2>
            <p>Examination date: {currentResult.date}</p>
          </div>
        </div>

        <div className="student-result-table-wrapper">
          <table className="student-result-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Maximum Marks</th>
                <th>Marks Obtained</th>
                <th>Percentage</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {subjectResults.map((subject) => {
                const subjectPercentage =
                  (subject.marks / subject.maxMarks) * 100;

                const subjectPassed =
                  subject.marks >= subject.maxMarks * 0.35;

                return (
                  <tr key={subject.subject}>
                    <td>{subject.subject}</td>
                    <td>{subject.maxMarks}</td>
                    <td>
                      <strong>{subject.marks}</strong>
                    </td>
                    <td>{subjectPercentage.toFixed(1)}%</td>
                    <td>
                      <span
                        className={
                          subjectPassed
                            ? "student-result-status-pass"
                            : "student-result-status-fail"
                        }
                      >
                        {subjectPassed ? "Pass" : "Fail"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr>
                <td><strong>Total</strong></td>
                <td><strong>{maxTotal}</strong></td>
                <td><strong>{total}</strong></td>
                <td><strong>{percentage.toFixed(2)}%</strong></td>
                <td>
                  <strong className={passed ? "student-pass" : "student-fail"}>
                    {passed ? "PASS" : "FAIL"}
                  </strong>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      
    </div>
  );
}

export default StudentExamResults;
