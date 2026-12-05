import React, { useEffect, useState } from "react";
import type { Exam } from "../../types/exam";
import { getAuthHeaders } from "../../services/authService";
import "./exams.css";

const API_URL = "http://localhost:8080/api/exams";

interface StudentMarkRow {
  studentId: number;
  rollNumber: string;
  studentName: string;
  className: string;
  section: string;
  marksObtained: number | null;
  totalMarks: number;
  percentage: number | null;
  grade: string | null;
  remarks: string | null;
}

interface MarksEntryProps {
  initialExamId?: number;
}

const MarksEntry: React.FC<MarksEntryProps> = ({ initialExamId }) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState(
    initialExamId ? String(initialExamId) : ""
  );
  const [students, setStudents] = useState<StudentMarkRow[]>([]);
  const [marksInput, setMarksInput] = useState<Record<number, string>>({});
  const [remarksInput, setRemarksInput] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (initialExamId) {
      setSelectedExamId(String(initialExamId));
    }
  }, [initialExamId]);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(API_URL, {
          headers: {
            ...getAuthHeaders(),
          },
        });
        if (!response.ok) {
          throw new Error("Unable to load examinations");
        }
        const data: Exam[] = await response.json();
        setExams(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, []);

  const loadStudentsForExam = async (examId: string) => {
    if (!examId) {
      setStudents([]);
      setMarksInput({});
      setRemarksInput({});
      return;
    }

    try {
      setStudentsLoading(true);
      setError("");
      const response = await fetch(`${API_URL}/${examId}/students`, {
        headers: {
          ...getAuthHeaders(),
        },
      });
      if (!response.ok) {
        const text = await response.text();
        let message = text;
        try {
          const parsed = JSON.parse(text);
          if (parsed?.message) message = parsed.message;
        } catch {
          // keep raw text
        }
        throw new Error(message || "Unable to load students for this exam");
      }
      const data: StudentMarkRow[] = await response.json();
      const rows = Array.isArray(data) ? data : [];
      setStudents(rows);

      const nextMarks: Record<number, string> = {};
      const nextRemarks: Record<number, string> = {};
      for (const row of rows) {
        nextMarks[row.studentId] =
          row.marksObtained !== null && row.marksObtained !== undefined
            ? String(row.marksObtained)
            : "";
        nextRemarks[row.studentId] = row.remarks ?? "";
      }
      setMarksInput(nextMarks);
      setRemarksInput(nextRemarks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load students");
    } finally {
      setStudentsLoading(false);
    }
  };

  useEffect(() => {
    loadStudentsForExam(selectedExamId);
  }, [selectedExamId]);

  const selectedExam = exams.find(
    (exam) => String(exam.id) === selectedExamId
  );

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    setError("");
    setSuccessMessage("");

    const entries: { studentId: number; marksObtained: number; remarks: string }[] = [];

    for (const student of students) {
      const raw = (marksInput[student.studentId] ?? "").trim();
      if (raw === "") {
        continue;
      }
      const numeric = Number(raw);
      if (Number.isNaN(numeric)) {
        setError(`Invalid marks entered for ${student.studentName}.`);
        return;
      }
      if (numeric < 0) {
        setError(`Marks cannot be negative for ${student.studentName}.`);
        return;
      }
      if (numeric > selectedExam.totalMarks) {
        setError(
          `Marks for ${student.studentName} cannot exceed ${selectedExam.totalMarks}.`
        );
        return;
      }
      entries.push({
        studentId: student.studentId,
        marksObtained: numeric,
        remarks: (remarksInput[student.studentId] ?? "").trim(),
      });
    }

    if (entries.length === 0) {
      setError("Please enter marks for at least one student before saving.");
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`${API_URL}/${selectedExam.id}/marks/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(entries),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save marks");
      }

      await loadStudentsForExam(String(selectedExam.id));
      setSuccessMessage("Marks saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save marks");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="exam-management-page">
      <div className="exam-page-header">
        <div>
          <h1>Marks Entry</h1>
          <p>Enter and manage student examination marks</p>
        </div>
      </div>

      <div className="exam-form-card">
        <h2>Select Examination</h2>

        {loading ? (
          <p>Loading examinations...</p>
        ) : (
          <div className="exam-form-grid">
            <div className="exam-form-group">
              <label>Select Exam</label>
              <select
                value={selectedExamId}
                onChange={(e) => {
                  setSelectedExamId(e.target.value);
                  setError("");
                  setSuccessMessage("");
                }}
              >
                <option value="">Choose an exam</option>
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.name} - Class {exam.className} ({exam.section}) - {exam.subject}
                  </option>
                ))}
              </select>
            </div>

            <div className="exam-form-group">
              <label>Subject</label>
              <input
                value={selectedExam?.subject ?? ""}
                placeholder="Select an exam first"
                readOnly
              />
            </div>

            <div className="exam-form-group">
              <label>Maximum Marks</label>
              <input
                value={selectedExam?.totalMarks ?? ""}
                placeholder="Select an exam first"
                readOnly
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <p style={{ color: "#d14343", marginBottom: "15px", fontWeight: 500 }}>
          {error}
        </p>
      )}

      {successMessage && (
        <p style={{ color: "#15803d", marginBottom: "15px", fontWeight: 600 }}>
          {successMessage}
        </p>
      )}

      {selectedExam && (
        <div className="exam-list-card">
          <div className="exam-list-header">
            <div>
              <h2>Student Marks</h2>
              <p>
                Class {selectedExam.className} - Section {selectedExam.section} |{" "}
                {selectedExam.subject} (Max: {selectedExam.totalMarks})
              </p>
            </div>
          </div>

          {studentsLoading ? (
            <p style={{ padding: "20px 0" }}>Loading students...</p>
          ) : students.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <h3>No Student Records Available</h3>
              <p style={{ color: "#7b8798", marginTop: "10px" }}>
                No students were found for Class {selectedExam.className} - Section{" "}
                {selectedExam.section}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveMarks}>
              <div className="exam-table-wrapper">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th>Roll No. / ID</th>
                      <th>Student Name</th>
                      <th>Marks Obtained</th>
                      <th>Max Marks</th>
                      <th>Grade</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.studentId}>
                        <td>{student.rollNumber || student.studentId}</td>
                        <td>{student.studentName}</td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={selectedExam.totalMarks}
                            step="0.01"
                            value={marksInput[student.studentId] ?? ""}
                            onChange={(e) => {
                              setMarksInput({
                                ...marksInput,
                                [student.studentId]: e.target.value,
                              });
                              setSuccessMessage("");
                            }}
                            placeholder={`0 - ${selectedExam.totalMarks}`}
                            style={{ width: "120px" }}
                          />
                        </td>
                        <td>{selectedExam.totalMarks}</td>
                        <td>{student.grade || "—"}</td>
                        <td>
                          <input
                            type="text"
                            value={remarksInput[student.studentId] ?? ""}
                            onChange={(e) => {
                              setRemarksInput({
                                ...remarksInput,
                                [student.studentId]: e.target.value,
                              });
                              setSuccessMessage("");
                            }}
                            placeholder="Optional remarks"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="exam-form-actions" style={{ marginTop: "20px" }}>
                <button type="submit" className="exam-save-btn" disabled={saving}>
                  {saving ? "Saving Marks..." : "Save Marks"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {!loading && exams.length === 0 && !error && (
        <div className="exam-list-card">
          No examinations available. Please create an exam first.
        </div>
      )}
    </div>
  );
};

export default MarksEntry;
