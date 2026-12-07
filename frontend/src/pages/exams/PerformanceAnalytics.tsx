import React, { useEffect, useMemo, useState } from "react";
import type { Exam } from "../../types/exam";
import {
  getClassPerformanceAnalytics,
  type ClassPerformanceAnalytics,
} from "../../services/examService";
import "./exams.css";

interface PerformanceAnalyticsProps {
  exams: Exam[];
}

const PerformanceAnalytics: React.FC<PerformanceAnalyticsProps> = ({ exams }) => {
  const examOptions = useMemo(() => {
    const map = new Map<
      string,
      { key: string; examName: string; className: string; section: string }
    >();
    for (const e of exams) {
      const key = `${e.name}||${e.className}||${e.section}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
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
  const [analytics, setAnalytics] = useState<ClassPerformanceAnalytics | null>(null);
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
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getClassPerformanceAnalytics(
          effectiveExamName,
          effectiveClass,
          effectiveSection
        );
        if (active) {
          setAnalytics(data);
        }
      } catch (err) {
        if (active) {
          setAnalytics(null);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load class performance analytics"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadAnalytics();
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

  const passPct = analytics ? Number(analytics.passPercentage || 0) : 0;
  const failPct = analytics ? Number(analytics.failPercentage || 0) : 0;
  const pieStyle =
    analytics && analytics.evaluatedStudents > 0
      ? {
          background: `conic-gradient(#15803d 0% ${passPct}%, #d14343 ${passPct}% 100%)`,
        }
      : { background: "#e2e8f0" };

  const maxBucketCount = analytics
    ? Math.max(1, ...analytics.distribution.map((b) => b.count))
    : 1;

  return (
    <div className="exam-management-page">
      <div className="exam-page-header">
        <div>
          <h1>Class Performance Analytics</h1>
          <p>
            Analyze pass/fail ratios, class averages, and subject-wise performance
            from actual recorded marks.
          </p>
        </div>
      </div>

      <div className="exam-form-card">
        <h2>Select Examination, Class & Section</h2>
        {examOptions.length === 0 ? (
          <p style={{ color: "#7b8798", margin: 0 }}>
            No examinations found. Create an examination and enter marks to view
            analytics.
          </p>
        ) : (
          <div className="exam-form-grid">
            <div className="exam-form-group">
              <label htmlFor="analytics-exam-select">Examination</label>
              <select
                id="analytics-exam-select"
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
              <label htmlFor="analytics-class-select">Class</label>
              <select
                id="analytics-class-select"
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
              <label htmlFor="analytics-section-select">Section</label>
              <select
                id="analytics-section-select"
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
          <p style={{ margin: 0, color: "#64748b" }}>
            Calculating class performance analytics...
          </p>
        </div>
      )}

      {!loading && analytics && !analytics.hasMarksData && (
        <div className="exam-list-card" style={{ textAlign: "center", padding: "40px 24px" }}>
          <h2 style={{ marginBottom: "8px" }}>No Marks Entered Yet</h2>
          <p style={{ color: "#7b8798", margin: 0 }}>
            Marks have not been recorded for {analytics.examName} (Class{" "}
            {analytics.className} - {analytics.section}). Total enrolled students:{" "}
            <strong>{analytics.totalStudents}</strong>.
          </p>
        </div>
      )}

      {!loading && analytics && analytics.hasMarksData && (
        <>
          <div className="exam-stats">
            <div className="exam-stat-card">
              <span>Total Students</span>
              <h2>{analytics.totalStudents}</h2>
            </div>
            <div className="exam-stat-card">
              <span>Students Passed</span>
              <h2 style={{ color: "#15803d" }}>{analytics.passedCount}</h2>
            </div>
            <div className="exam-stat-card">
              <span>Students Failed</span>
              <h2 style={{ color: "#d14343" }}>{analytics.failedCount}</h2>
            </div>
            <div className="exam-stat-card">
              <span>Class Average</span>
              <h2>{Number(analytics.classAveragePercentage).toFixed(2)}%</h2>
            </div>
          </div>

          <div className="exam-stats">
            <div className="exam-stat-card">
              <span>Highest Marks</span>
              <h2>
                {analytics.highestMarks !== null
                  ? `${analytics.highestMarks} / ${analytics.highestTotalMaxMarks}`
                  : "—"}
              </h2>
            </div>
            <div className="exam-stat-card">
              <span>Lowest Marks</span>
              <h2>
                {analytics.lowestMarks !== null
                  ? `${analytics.lowestMarks} / ${analytics.lowestTotalMaxMarks}`
                  : "—"}
              </h2>
            </div>
            <div className="exam-stat-card">
              <span>Pass Percentage</span>
              <h2 style={{ color: "#15803d" }}>{passPct.toFixed(2)}%</h2>
            </div>
            <div className="exam-stat-card">
              <span>Fail Percentage</span>
              <h2 style={{ color: "#d14343" }}>{failPct.toFixed(2)}%</h2>
            </div>
          </div>

          {(analytics.absentCount > 0 || analytics.incompleteCount > 0) && (
            <div className="exam-info-banner">
              <span>
                <strong>Excluded from Averages:</strong>{" "}
                {analytics.absentCount} Absent student(s) &bull;{" "}
                {analytics.incompleteCount} Incomplete result(s) (missing marks are
                never counted as zero). Evaluated students:{" "}
                <strong>{analytics.evaluatedStudents}</strong>.
              </span>
            </div>
          )}

          <div className="exam-charts-grid">
            {/* Subject-wise Average Marks Bar Chart */}
            <div className="exam-list-card" style={{ marginBottom: 0 }}>
              <div className="exam-list-header">
                <div>
                  <h2>Subject-Wise Average Marks</h2>
                  <p>Average marks and percentage per subject</p>
                </div>
              </div>
              <div className="exam-bar-list">
                {analytics.subjectWisePerformance.map((sub) => {
                  const pct = Math.min(100, Math.max(0, Number(sub.averagePercentage || 0)));
                  return (
                    <div key={sub.examId} className="exam-bar-item">
                      <div className="exam-bar-meta">
                        <strong>{sub.subject}</strong>
                        <span>
                          {Number(sub.averageMarks).toFixed(1)} / {sub.maxMarks} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="exam-bar-track">
                        <div
                          className="exam-bar-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pass vs Fail Pie Chart */}
            <div className="exam-list-card" style={{ marginBottom: 0 }}>
              <div className="exam-list-header">
                <div>
                  <h2>Pass vs Fail Ratio</h2>
                  <p>Based on {analytics.evaluatedStudents} evaluated student(s)</p>
                </div>
              </div>
              <div className="exam-pie-wrapper">
                <div className="exam-pie-chart" style={pieStyle}>
                  <div className="exam-pie-hole">
                    <strong>{passPct.toFixed(0)}%</strong>
                    <span>Pass Rate</span>
                  </div>
                </div>
                <div className="exam-pie-legend">
                  <div className="exam-legend-row">
                    <span className="exam-legend-dot" style={{ background: "#15803d" }} />
                    <span>
                      Passed: <strong>{analytics.passedCount}</strong> ({passPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="exam-legend-row">
                    <span className="exam-legend-dot" style={{ background: "#d14343" }} />
                    <span>
                      Failed: <strong>{analytics.failedCount}</strong> ({failPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="exam-legend-row">
                    <span className="exam-legend-dot" style={{ background: "#94a3b8" }} />
                    <span>
                      Absent: <strong>{analytics.absentCount}</strong>
                    </span>
                  </div>
                  <div className="exam-legend-row">
                    <span className="exam-legend-dot" style={{ background: "#f59e0b" }} />
                    <span>
                      Incomplete: <strong>{analytics.incompleteCount}</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Student Performance Distribution Chart */}
          <div className="exam-list-card" style={{ marginTop: "25px" }}>
            <div className="exam-list-header">
              <div>
                <h2>Student Performance Distribution</h2>
                <p>Number of students across percentage brackets</p>
              </div>
            </div>
            <div className="exam-dist-chart">
              {analytics.distribution.map((bucket) => {
                const heightPct = Math.round((bucket.count / maxBucketCount) * 100);
                return (
                  <div key={bucket.label} className="exam-dist-col">
                    <span className="exam-dist-count">{bucket.count}</span>
                    <div className="exam-dist-track">
                      <div
                        className="exam-dist-fill"
                        style={{
                          height: `${bucket.count > 0 ? Math.max(8, heightPct) : 0}%`,
                          background:
                            bucket.label === "Below 35%" ? "#d14343" : "#3157c8",
                        }}
                      />
                    </div>
                    <span className="exam-dist-label">{bucket.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PerformanceAnalytics;
