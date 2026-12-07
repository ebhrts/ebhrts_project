import React, { useEffect, useMemo, useState } from "react";
import type { Exam } from "../../types/exam";
import { getMeritList, type MeritListResponse } from "../../services/examService";
import "./exams.css";

interface MeritListProps {
  exams: Exam[];
}

const MeritList: React.FC<MeritListProps> = ({ exams }) => {
  const examOptions = useMemo(() => {
    const map = new Map<
      string,
      { examName: string; className: string; section: string }
    >();
    for (const e of exams) {
      const key = `${e.name}||${e.className}||${e.section}`;
      if (!map.has(key)) {
        map.set(key, {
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
  const [meritData, setMeritData] = useState<MeritListResponse | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"rank" | "name" | "percentage">("rank");
  const [loading, setLoading] = useState(false);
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

  useEffect(() => {
    if (!effectiveExamName || !effectiveClass || !effectiveSection) {
      return;
    }

    let active = true;
    const loadMeritList = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getMeritList(
          effectiveExamName,
          effectiveClass,
          effectiveSection
        );
        if (active) {
          setMeritData(data);
        }
      } catch (err) {
        if (active) {
          setMeritData(null);
          setError(
            err instanceof Error ? err.message : "Unable to load merit list"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadMeritList();
    return () => {
      active = false;
    };
  }, [effectiveExamName, effectiveClass, effectiveSection]);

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

  const filteredAndSortedMerit = useMemo(() => {
    if (!meritData) return [];
    const q = search.trim().toLowerCase();
    const list = meritData.fullMeritList.filter(
      (entry) =>
        entry.studentName.toLowerCase().includes(q) ||
        entry.rollNumber.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      if (sortBy === "name") {
        return a.studentName.localeCompare(b.studentName);
      }
      if (sortBy === "percentage") {
        return Number(b.percentage) - Number(a.percentage);
      }
      return a.rank - b.rank;
    });
  }, [meritData, search, sortBy]);

  return (
    <div className="exam-management-page">
      <div className="exam-page-header">
        <div>
          <h1>Student Ranking & Merit List</h1>
          <p>
            Automatic class-wise ranking with tie handling. Absent and incomplete
            students are excluded from ranking.
          </p>
        </div>
      </div>

      <div className="exam-form-card">
        <h2>Select Examination, Class & Section</h2>
        {examOptions.length === 0 ? (
          <p style={{ color: "#7b8798", margin: 0 }}>
            No examinations found. Create an examination first.
          </p>
        ) : (
          <div className="exam-form-grid">
            <div className="exam-form-group">
              <label htmlFor="merit-exam-select">Examination</label>
              <select
                id="merit-exam-select"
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
              <label htmlFor="merit-class-select">Class</label>
              <select
                id="merit-class-select"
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
              <label htmlFor="merit-section-select">Section</label>
              <select
                id="merit-section-select"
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
          </div>
        )}
      </div>

      {error && (
        <div className="exam-list-card" style={{ borderColor: "#fecaca" }}>
          <p style={{ color: "#d14343", margin: 0, fontWeight: 500 }}>{error}</p>
        </div>
      )}

      {loading && (
        <div className="exam-list-card">
          <p style={{ margin: 0, color: "#64748b" }}>Loading merit list...</p>
        </div>
      )}

      {!loading && meritData && (
        <>
          <div className="exam-stats">
            <div className="exam-stat-card">
              <span>Total Students</span>
              <h2>{meritData.totalStudents}</h2>
            </div>
            <div className="exam-stat-card">
              <span>Ranked Students</span>
              <h2 style={{ color: "#15803d" }}>{meritData.rankedCount}</h2>
            </div>
            <div className="exam-stat-card">
              <span>Absent (Excluded)</span>
              <h2 style={{ color: "#64748b" }}>{meritData.absentCount}</h2>
            </div>
            <div className="exam-stat-card">
              <span>Incomplete (Excluded)</span>
              <h2 style={{ color: "#d97706" }}>{meritData.incompleteCount}</h2>
            </div>
          </div>

          {/* Top 10 Performers */}
          <div className="exam-list-card">
            <div className="exam-list-header">
              <div>
                <h2>Top 10 Performers</h2>
                <p>
                  {meritData.examName} &bull; Class {meritData.className} -{" "}
                  {meritData.section}
                </p>
              </div>
            </div>

            {meritData.topPerformers.length === 0 ? (
              <p style={{ color: "#7b8798", margin: 0 }}>
                No ranked performers available yet. Enter complete marks for
                students to generate rankings.
              </p>
            ) : (
              <div className="exam-table-wrapper">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Roll No.</th>
                      <th>Student Name</th>
                      <th>Total Marks</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {meritData.topPerformers.map((entry) => (
                      <tr key={entry.studentId}>
                        <td>
                          <span className="exam-rank-badge">#{entry.rank}</span>
                        </td>
                        <td>{entry.rollNumber}</td>
                        <td>
                          <strong>{entry.studentName}</strong>
                        </td>
                        <td>
                          {entry.totalMarksObtained} / {entry.totalMaxMarks}
                        </td>
                        <td>{Number(entry.percentage).toFixed(2)}%</td>
                        <td>{entry.overallGrade}</td>
                        <td>
                          <span
                            className={
                              entry.resultStatus === "PASS"
                                ? "student-result-status-pass"
                                : "student-result-status-fail"
                            }
                          >
                            {entry.resultStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Complete Class Merit List */}
          <div className="exam-list-card">
            <div className="exam-list-header">
              <div>
                <h2>Complete Class Merit List</h2>
                <p>All evaluated students in Class {meritData.className} - {meritData.section}</p>
              </div>
              <div className="exam-filters">
                <input
                  type="search"
                  placeholder="Search name or roll no..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "rank" | "name" | "percentage")
                  }
                >
                  <option value="rank">Sort by Rank</option>
                  <option value="percentage">Sort by Percentage</option>
                  <option value="name">Sort by Name</option>
                </select>
              </div>
            </div>

            <div className="exam-table-wrapper">
              <table className="exam-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Roll No.</th>
                    <th>Student Name</th>
                    <th>Total Marks</th>
                    <th>Percentage</th>
                    <th>Grade</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedMerit.length > 0 ? (
                    filteredAndSortedMerit.map((entry) => (
                      <tr key={entry.studentId}>
                        <td>
                          <strong>Rank {entry.rank}</strong>
                        </td>
                        <td>{entry.rollNumber}</td>
                        <td>{entry.studentName}</td>
                        <td>
                          {entry.totalMarksObtained} / {entry.totalMaxMarks}
                        </td>
                        <td>{Number(entry.percentage).toFixed(2)}%</td>
                        <td>{entry.overallGrade}</td>
                        <td>
                          <span
                            className={
                              entry.resultStatus === "PASS"
                                ? "student-result-status-pass"
                                : "student-result-status-fail"
                            }
                          >
                            {entry.resultStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="exam-empty">
                        No ranked students match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Excluded Students */}
          {meritData.excludedStudents.length > 0 && (
            <div className="exam-list-card">
              <div className="exam-list-header">
                <div>
                  <h2>Excluded from Ranking (Absent / Incomplete)</h2>
                  <p>
                    Students who were absent or have missing subject marks are not
                    assigned a rank.
                  </p>
                </div>
              </div>
              <div className="exam-table-wrapper">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th>Roll No.</th>
                      <th>Student Name</th>
                      <th>Reason</th>
                      <th>Subjects Completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {meritData.excludedStudents.map((ex) => (
                      <tr key={ex.studentId}>
                        <td>{ex.rollNumber}</td>
                        <td>{ex.studentName}</td>
                        <td>
                          <span className="exam-status upcoming">{ex.reason}</span>
                        </td>
                        <td>
                          {ex.completedSubjects} / {ex.totalSubjects}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MeritList;
