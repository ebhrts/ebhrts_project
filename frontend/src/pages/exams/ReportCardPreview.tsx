import React, { useEffect, useMemo, useState } from "react";
import type { Exam } from "../../types/exam";
import {
  getStudentsForExam,
  getTeacherReportCard,
  type ReportCardData,
  type StudentMarkRow,
} from "../../services/examService";
import { downloadReportCardPdf } from "../../utils/reportCardPdf";
import "./exams.css";

interface ReportCardPreviewProps {
  exams: Exam[];
}

const ReportCardPreview: React.FC<ReportCardPreviewProps> = ({ exams }) => {
  const examOptions = useMemo(() => {
    const map = new Map<
      string,
      { examId: number; examName: string; className: string; section: string }
    >();
    for (const e of exams) {
      const key = `${e.name}||${e.className}||${e.section}`;
      if (!map.has(key)) {
        map.set(key, {
          examId: e.id,
          examName: e.name,
          className: e.className,
          section: e.section,
        });
      }
    }
    return Array.from(map.values());
  }, [exams]);

  const [selectedExamName, setSelectedExamName] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [students, setStudents] = useState<StudentMarkRow[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [reportCard, setReportCard] = useState<ReportCardData | null>(null);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [loadingCard, setLoadingCard] = useState(false);
  const [error, setError] = useState("");

  const effectiveExamName = selectedExamName || examOptions[0]?.examName || "";
  const effectiveClass =
    selectedClass ||
    examOptions.find((o) => o.examName === effectiveExamName)?.className ||
    "";
  const effectiveSection =
    selectedSection ||
    examOptions.find(
      (o) => o.examName === effectiveExamName && o.className === effectiveClass
    )?.section ||
    "";

  const distinctExamNames = useMemo(
    () => Array.from(new Set(examOptions.map((o) => o.examName))),
    [examOptions]
  );

  const distinctClasses = useMemo(
    () =>
      Array.from(
        new Set(
          examOptions
            .filter((o) => !effectiveExamName || o.examName === effectiveExamName)
            .map((o) => o.className)
        )
      ),
    [examOptions, effectiveExamName]
  );

  const distinctSections = useMemo(
    () =>
      Array.from(
        new Set(
          examOptions
            .filter(
              (o) =>
                (!effectiveExamName || o.examName === effectiveExamName) &&
                (!effectiveClass || o.className === effectiveClass)
            )
            .map((o) => o.section)
        )
      ),
    [examOptions, effectiveExamName, effectiveClass]
  );

  const matchingExamId = useMemo(() => {
    const match = examOptions.find(
      (o) =>
        o.examName === effectiveExamName &&
        o.className === effectiveClass &&
        o.section === effectiveSection
    );
    return match?.examId;
  }, [examOptions, effectiveExamName, effectiveClass, effectiveSection]);

  useEffect(() => {
    if (!matchingExamId) {
      return;
    }

    let active = true;
    const loadStudents = async () => {
      try {
        setStudentsLoading(true);
        setError("");
        const rows = await getStudentsForExam(matchingExamId);
        if (active) {
          setStudents(rows);
          if (rows.length > 0) {
            setSelectedStudentId(String(rows[0].studentId));
          } else {
            setSelectedStudentId("");
            setReportCard(null);
          }
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load students");
        }
      } finally {
        if (active) {
          setStudentsLoading(false);
        }
      }
    };

    void loadStudents();
    return () => {
      active = false;
    };
  }, [matchingExamId]);

  useEffect(() => {
    if (!effectiveExamName || !effectiveClass || !effectiveSection || !selectedStudentId) {
      return;
    }

    let active = true;
    const loadReportCard = async () => {
      try {
        setLoadingCard(true);
        setError("");
        const data = await getTeacherReportCard(
          effectiveExamName,
          effectiveClass,
          effectiveSection,
          Number(selectedStudentId)
        );
        if (active) {
          setReportCard(data);
        }
      } catch (err) {
        if (active) {
          setReportCard(null);
          setError(
            err instanceof Error ? err.message : "Unable to load report card"
          );
        }
      } finally {
        if (active) {
          setLoadingCard(false);
        }
      }
    };

    void loadReportCard();
    return () => {
      active = false;
    };
  }, [effectiveExamName, effectiveClass, effectiveSection, selectedStudentId]);

  const handleExamNameChange = (name: string) => {
    setSelectedExamName(name);
    const match = examOptions.find((o) => o.examName === name);
    if (match) {
      setSelectedClass(match.className);
      setSelectedSection(match.section);
    }
  };

  const handleClassChange = (cls: string) => {
    setSelectedClass(cls);
    const match = examOptions.find(
      (o) => o.examName === effectiveExamName && o.className === cls
    );
    if (match) {
      setSelectedSection(match.section);
    }
  };

  return (
    <div className="exam-management-page">
      <div className="exam-page-header">
        <div>
          <h1>Student Report Card Generation</h1>
          <p>
            Preview and download official A4 PDF report cards from recorded
            examination marks.
          </p>
        </div>

        {reportCard && (
          <button
            type="button"
            className="exam-add-btn"
            onClick={() => downloadReportCardPdf(reportCard, "Report Card")}
          >
            Download Report Card PDF
          </button>
        )}
      </div>

      <div className="exam-form-card">
        <h2>Select Examination & Student</h2>
        {examOptions.length === 0 ? (
          <p style={{ color: "#7b8798", margin: 0 }}>
            No examinations found. Create an examination first.
          </p>
        ) : (
          <div className="exam-form-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
            <div className="exam-form-group">
              <label htmlFor="rc-exam-select">Examination</label>
              <select
                id="rc-exam-select"
                value={effectiveExamName}
                onChange={(e) => handleExamNameChange(e.target.value)}
              >
                {distinctExamNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="exam-form-group">
              <label htmlFor="rc-class-select">Class</label>
              <select
                id="rc-class-select"
                value={effectiveClass}
                onChange={(e) => handleClassChange(e.target.value)}
              >
                {distinctClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    Class {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="exam-form-group">
              <label htmlFor="rc-section-select">Section</label>
              <select
                id="rc-section-select"
                value={effectiveSection}
                onChange={(e) => setSelectedSection(e.target.value)}
              >
                {distinctSections.map((sec) => (
                  <option key={sec} value={sec}>
                    Section {sec}
                  </option>
                ))}
              </select>
            </div>

            <div className="exam-form-group">
              <label htmlFor="rc-student-select">Student</label>
              <select
                id="rc-student-select"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={studentsLoading || students.length === 0}
              >
                {students.length === 0 ? (
                  <option value="">No students found</option>
                ) : (
                  students.map((s) => (
                    <option key={s.studentId} value={s.studentId}>
                      {s.studentName} ({s.rollNumber})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="exam-list-card" style={{ borderColor: "#fecaca" }}>
          <p style={{ color: "#d14343", margin: 0, fontWeight: 500 }}>{error}</p>
        </div>
      )}

      {loadingCard && (
        <div className="exam-list-card">
          <p style={{ margin: 0, color: "#64748b" }}>Loading report card preview...</p>
        </div>
      )}

      {!loadingCard && reportCard && (
        <div className="report-card-sheet">
          <div className="report-card-banner">
            <div className="report-card-brand">
              <div className="report-card-logo">ES</div>
              <div>
                <h2>{reportCard.schoolName}</h2>
                <p>
                  Academic Year {reportCard.academicYear} &bull; Official Progress
                  Report Card
                </p>
              </div>
            </div>
            <div className="report-card-badge">REPORT CARD</div>
          </div>

          <div className="report-card-meta-grid">
            <div>
              <span>Student Name</span>
              <strong>{reportCard.studentName}</strong>
            </div>
            <div>
              <span>Roll Number</span>
              <strong>{reportCard.rollNumber}</strong>
            </div>
            <div>
              <span>Class & Section</span>
              <strong>
                Class {reportCard.className} - {reportCard.section}
              </strong>
            </div>
            <div>
              <span>Examination</span>
              <strong>{reportCard.examName}</strong>
            </div>
            <div>
              <span>Exam Date</span>
              <strong>{reportCard.examDate || "—"}</strong>
            </div>
            <div>
              <span>Class Rank</span>
              <strong>
                {reportCard.rank !== null && reportCard.rank !== undefined
                  ? `#${reportCard.rank}`
                  : "N/A"}
              </strong>
            </div>
          </div>

          <div className="exam-table-wrapper" style={{ marginTop: "20px" }}>
            <table className="exam-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Max Marks</th>
                  <th>Marks Obtained</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {reportCard.subjects.map((sub) => (
                  <tr key={sub.subject}>
                    <td>
                      <strong>{sub.subject}</strong>
                    </td>
                    <td>{sub.maxMarks}</td>
                    <td>
                      {sub.marksObtained !== null && sub.marksObtained !== undefined
                        ? sub.marksObtained
                        : sub.status === "ABSENT"
                        ? "AB"
                        : "—"}
                    </td>
                    <td>
                      {sub.percentage !== null && sub.percentage !== undefined
                        ? `${Number(sub.percentage).toFixed(1)}%`
                        : "—"}
                    </td>
                    <td>{sub.grade || "—"}</td>
                    <td>
                      <span
                        className={
                          sub.status === "PASS"
                            ? "student-result-status-pass"
                            : "student-result-status-fail"
                        }
                      >
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>
                    <strong>Grand Total</strong>
                  </td>
                  <td>
                    <strong>{reportCard.totalMaxMarks}</strong>
                  </td>
                  <td>
                    <strong>{reportCard.totalMarksObtained}</strong>
                  </td>
                  <td>
                    <strong>
                      {Number(reportCard.overallPercentage ?? 0).toFixed(2)}%
                    </strong>
                  </td>
                  <td>
                    <strong>{reportCard.overallGrade || "—"}</strong>
                  </td>
                  <td>
                    <strong
                      className={
                        reportCard.resultStatus === "PASS"
                          ? "student-pass"
                          : "student-fail"
                      }
                    >
                      {reportCard.resultStatus}
                    </strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="report-card-remarks">
            <strong>Teacher Remarks:</strong>{" "}
            <span>
              {reportCard.teacherRemarks && reportCard.teacherRemarks.trim()
                ? reportCard.teacherRemarks
                : reportCard.resultStatus === "PASS"
                ? "Consistent performance. Keep up the good work."
                : reportCard.resultStatus === "ABSENT"
                ? "Student was absent during the examination."
                : "Needs focused improvement in weak subjects."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportCardPreview;
