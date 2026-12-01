
import { useState } from "react";
import "./StudentExamsResults.css";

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


const examResults: ExamResult[] = [
  {
    examName: "Unit Test 1",
    date: "10 Dec 2026",
    subjects: [
      { subject: "English", marks: 82, maxMarks: 100 },
      { subject: "Mathematics", marks: 95, maxMarks: 100 },
      { subject: "Science", marks: 88, maxMarks: 100 },
      { subject: "Social Studies", marks: 79, maxMarks: 100 },
      { subject: "Telugu", marks: 91, maxMarks: 100 },
      { subject: "Hindi", marks: 85, maxMarks: 100 },
    ],
  },
  {
    examName: "Unit Test 2",
    date: "20 Dec 2026",
    subjects: [
      { subject: "English", marks: 78, maxMarks: 100 },
      { subject: "Mathematics", marks: 89, maxMarks: 100 },
      { subject: "Science", marks: 82, maxMarks: 100 },
      { subject: "Social Studies", marks: 80, maxMarks: 100 },
      { subject: "Telugu", marks: 85, maxMarks: 100 },
      { subject: "Hindi", marks: 78, maxMarks: 100 },
    ],
  },
  {
    examName: "Unit Test 3",
    date: "10 Jan 2027",
    subjects: [
      { subject: "English", marks: 84, maxMarks: 100 },
      { subject: "Mathematics", marks: 90, maxMarks: 100 },
      { subject: "Science", marks: 86, maxMarks: 100 },
      { subject: "Social Studies", marks: 82, maxMarks: 100 },
      { subject: "Telugu", marks: 88, maxMarks: 100 },
      { subject: "Hindi", marks: 80, maxMarks: 100 },
    ],
  },
  {
    examName: "Unit Test 4",
    date: "25 Jan 2027",
    subjects: [
      { subject: "English", marks: 90, maxMarks: 100 },
      { subject: "Mathematics", marks: 93, maxMarks: 100 },
      { subject: "Science", marks: 89, maxMarks: 100 },
      { subject: "Social Studies", marks: 85, maxMarks: 100 },
      { subject: "Telugu", marks: 92, maxMarks: 100 },
      { subject: "Hindi", marks: 87, maxMarks: 100 },
    ],
  },
  {
    examName: "Quarterly Examination",
    date: "15 Feb 2027",
    subjects: [
      { subject: "English", marks: 76, maxMarks: 100 },
      { subject: "Mathematics", marks: 88, maxMarks: 100 },
      { subject: "Science", marks: 81, maxMarks: 100 },
      { subject: "Social Studies", marks: 85, maxMarks: 100 },
      { subject: "Telugu", marks: 90, maxMarks: 100 },
      { subject: "Hindi", marks: 78, maxMarks: 100 },
    ],
  },
  {
    examName: "Half Yearly Examination",
    date: "20 Feb 2027",
    subjects: [
      { subject: "English", marks: 89, maxMarks: 100 },
      { subject: "Mathematics", marks: 92, maxMarks: 100 },
      { subject: "Science", marks: 87, maxMarks: 100 },
      { subject: "Social Studies", marks: 83, maxMarks: 100 },
      { subject: "Telugu", marks: 94, maxMarks: 100 },
      { subject: "Hindi", marks: 86, maxMarks: 100 },
    ],
  },
  {
    examName: "Final Year Examination",
    date: "25 Mar 2027",
    subjects: [
      { subject: "English", marks: 92, maxMarks: 100 },
      { subject: "Mathematics", marks: 96, maxMarks: 100 },
      { subject: "Science", marks: 94, maxMarks: 100 },
      { subject: "Social Studies", marks: 90, maxMarks: 100 },
      { subject: "Telugu", marks: 95, maxMarks: 100 },
      { subject: "Hindi", marks: 91, maxMarks: 100 },
    ],
  },
];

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
  const [selectedExam, setSelectedExam] = useState(0);

  const currentResult = examResults[selectedExam];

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
