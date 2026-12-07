import React, { useEffect, useState } from "react";
import type { Exam, ExamStatus } from "../../types/exam";
import {
  createExam,
  deleteExam,
  getExamPermissions,
  getExams,
  updateExam,
  type ExamPermission,
} from "../../services/examService";
import MarksEntry from "./MarksEntry";
import PerformanceAnalytics from "./PerformanceAnalytics";
import MeritList from "./MeritList";
import ReportCardPreview from "./ReportCardPreview";
import "./exams.css";

const ExamAssignmentManagement: React.FC = () => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [activeView, setActiveView] = useState<
    "exams" | "marks" | "analytics" | "merit" | "reportCard"
  >("exams");
  const [selectedMarksExamId, setSelectedMarksExamId] = useState<number | undefined>(undefined);
  const [permissions, setPermissions] = useState<ExamPermission | null>(null);

  const [form, setForm] = useState({
    name: "",
    className: "10",
    section: "A",
    subject: "",
    examDate: "",
    totalMarks: "50",
    duration: "60",
  });

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"All" | ExamStatus>("All");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchExams = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getExams();
      setExams(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load examinations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void fetchExams();
        void getExamPermissions().then((perm) => {
          if (active) {
            setPermissions(perm);
            if (perm.assignedClass) {
              setForm((prev) => ({
                ...prev,
                className: perm.assignedClass || prev.className,
                section: perm.assignedSection || prev.section,
              }));
            }
          }
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm({
      name: "",
      className: permissions?.assignedClass || "10",
      section: permissions?.assignedSection || "A",
      subject: "",
      examDate: "",
      totalMarks: "50",
      duration: "60",
    });
    setEditingId(null);
  };

  const canManageExamRow = (exam: Exam): boolean => {
    if (!permissions?.canCreateExam) return false;
    if (!permissions.assignedClass) return true; // Admin
    const norm = (val: string) =>
      val.trim().toLowerCase().replace(/^(class|grade)\s*/i, "").replace(/(\d+)(st|nd|rd|th)\b/i, "$1").trim();
    const classMatches = norm(exam.className) === norm(permissions.assignedClass);
    const sectionMatches =
      !permissions.assignedSection ||
      exam.section.trim().toLowerCase() === permissions.assignedSection.trim().toLowerCase();
    return classMatches && sectionMatches;
  };

  const handleAddExam = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const existingExam = exams.find((exam) => exam.id === editingId);
    const payload = {
      name: form.name,
      className: form.className,
      section: form.section,
      subject: form.subject,
      examDate: form.examDate,
      totalMarks: Number(form.totalMarks),
      duration: Number(form.duration),
      status: existingExam?.status ?? ("UPCOMING" as ExamStatus),
    };

    try {
      setSaving(true);
      if (editingId !== null) {
        await updateExam(editingId, payload);
      } else {
        await createExam(payload);
      }

      await fetchExams();
      resetForm();
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save examination");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (exam: Exam) => {
    setForm({
      name: exam.name,
      className: exam.className,
      section: exam.section,
      subject: exam.subject,
      examDate: exam.examDate,
      totalMarks: String(exam.totalMarks),
      duration: String(exam.duration),
    });
    setEditingId(exam.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this exam?")) {
      return;
    }

    try {
      setError("");
      await deleteExam(id);
      await fetchExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete examination");
    }
  };

  const handleOpenMarks = (examId?: number) => {
    setSelectedMarksExamId(examId);
    setActiveView("marks");
  };

  const filteredExams = exams.filter((exam) => {
    const matchesSearch =
      exam.name.toLowerCase().includes(search.toLowerCase()) ||
      exam.subject.toLowerCase().includes(search.toLowerCase()) ||
      exam.className.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" || exam.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const renderSubNav = () => (
    <div className="exam-subtabs">
      <button
        type="button"
        className={activeView === "exams" ? "exam-add-btn" : "exam-cancel-btn"}
        onClick={() => setActiveView("exams")}
      >
        Exam Schedule
      </button>
      <button
        type="button"
        className={activeView === "marks" ? "exam-add-btn" : "exam-cancel-btn"}
        onClick={() => setActiveView("marks")}
      >
        Marks Entry
      </button>
      <button
        type="button"
        className={activeView === "analytics" ? "exam-add-btn" : "exam-cancel-btn"}
        onClick={() => setActiveView("analytics")}
      >
        Performance Analytics
      </button>
      <button
        type="button"
        className={activeView === "merit" ? "exam-add-btn" : "exam-cancel-btn"}
        onClick={() => setActiveView("merit")}
      >
        Merit List & Ranking
      </button>
      <button
        type="button"
        className={activeView === "reportCard" ? "exam-add-btn" : "exam-cancel-btn"}
        onClick={() => setActiveView("reportCard")}
      >
        Report Cards
      </button>
    </div>
  );

  if (activeView === "marks") {
    return (
      <div>
        <div className="exam-management-page" style={{ paddingBottom: 0 }}>
          {renderSubNav()}
        </div>
        <MarksEntry initialExamId={selectedMarksExamId} />
      </div>
    );
  }

  if (activeView === "analytics") {
    return (
      <div>
        <div className="exam-management-page" style={{ paddingBottom: 0 }}>
          {renderSubNav()}
        </div>
        <PerformanceAnalytics exams={exams} />
      </div>
    );
  }

  if (activeView === "merit") {
    return (
      <div>
        <div className="exam-management-page" style={{ paddingBottom: 0 }}>
          {renderSubNav()}
        </div>
        <MeritList exams={exams} />
      </div>
    );
  }

  if (activeView === "reportCard") {
    return (
      <div>
        <div className="exam-management-page" style={{ paddingBottom: 0 }}>
          {renderSubNav()}
        </div>
        <ReportCardPreview exams={exams} />
      </div>
    );
  }

  return (
    <div className="exam-management-page">
      {renderSubNav()}

      <div className="exam-page-header">
        <div>
          <h1>Exam Management</h1>
          <p>Create, schedule and manage examinations for your classes.</p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {permissions?.canCreateExam && (
            <button
              className="exam-add-btn"
              onClick={() => {
                if (showForm) {
                  resetForm();
                }
                setShowForm(!showForm);
              }}
            >
              {showForm ? "Close Form" : "+ Create New Exam"}
            </button>
          )}
        </div>
      </div>

      {permissions && !permissions.canCreateExam && (
        <div className="exam-info-banner">
          <span>
            <strong>View & Marks Access Only:</strong> {permissions.message}
          </span>
        </div>
      )}

      {error && (
        <p style={{ color: "#d14343", marginBottom: "16px", fontWeight: 500 }}>
          {error}
        </p>
      )}

      <div className="exam-stats">
        <div className="exam-stat-card">
          <span>Total Exams</span>
          <h2>{exams.length}</h2>
        </div>

        <div className="exam-stat-card">
          <span>Upcoming Exams</span>
          <h2>{exams.filter((e) => e.status === "UPCOMING").length}</h2>
        </div>

        <div className="exam-stat-card">
          <span>Ongoing Exams</span>
          <h2>{exams.filter((e) => e.status === "ONGOING").length}</h2>
        </div>

        <div className="exam-stat-card">
          <span>Completed Exams</span>
          <h2>{exams.filter((e) => e.status === "COMPLETED").length}</h2>
        </div>
      </div>

      {showForm && (
        <div className="exam-form-card">
          <h2>{editingId !== null ? "Edit Examination" : "Create Examination"}</h2>

          <form onSubmit={handleAddExam}>
            <div className="exam-form-grid">
              <div className="exam-form-group">
                <label>Exam Name</label>
                <select
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Exam</option>
                  <option value="Unit Test 1">Unit Test 1</option>
                  <option value="Unit Test 2">Unit Test 2</option>
                  <option value="Unit Test 3">Unit Test 3</option>
                  <option value="Unit Test 4">Unit Test 4</option>
                  <option value="Quarterly Examination">
                    Quarterly Examination
                  </option>
                  <option value="Half-Yearly Examination">
                    Half-Yearly Examination
                  </option>
                  <option value="Final Examination">Final Examination</option>
                </select>
              </div>

              <div className="exam-form-group">
                <label>Class</label>
                <select
                  name="className"
                  value={permissions?.assignedClass || form.className}
                  onChange={handleChange}
                  disabled={Boolean(permissions?.assignedClass)}
                >
                  {(permissions?.assignedClass
                    ? [permissions.assignedClass]
                    : ["6", "7", "8", "9", "10"]
                  ).map((item) => (
                    <option key={item} value={item}>
                      Class {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="exam-form-group">
                <label>Section</label>
                <select
                  name="section"
                  value={permissions?.assignedSection || form.section}
                  onChange={handleChange}
                  disabled={Boolean(permissions?.assignedSection)}
                >
                  {(permissions?.assignedSection
                    ? [permissions.assignedSection]
                    : ["A", "B", "C", "D"]
                  ).map((item) => (
                    <option key={item} value={item}>
                      Section {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="exam-form-group">
                <label>Subject</label>
                <select
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Subject</option>
                  <option value="Mathematics">Mathematics</option>
                  <option value="Science">Science</option>
                  <option value="English">English</option>
                  <option value="Social Studies">Social Studies</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>

              <div className="exam-form-group">
                <label>Exam Date</label>
                <input
                  type="date"
                  name="examDate"
                  value={form.examDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="exam-form-group">
                <label>Total Marks</label>
                <input
                  type="number"
                  name="totalMarks"
                  min="1"
                  value={form.totalMarks}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="exam-form-group">
                <label>Duration (Minutes)</label>
                <select
                  name="duration"
                  value={form.duration}
                  onChange={handleChange}
                >
                  <option value="60">1 Hour (60 mins)</option>
                  <option value="90">1.5 Hours (90 mins)</option>
                  <option value="120">2 Hours (120 mins)</option>
                  <option value="150">2.5 Hours (150 mins)</option>
                  <option value="180">3 Hours (180 mins)</option>
                </select>
              </div>
            </div>

            <div className="exam-form-actions">
              <button
                type="button"
                className="exam-cancel-btn"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="exam-save-btn" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId !== null
                  ? "Update Exam"
                  : "Create Exam"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="exam-list-card">
        <div className="exam-list-header">
          <div>
            <h2>Examination Schedule</h2>
            <p>View and manage all your examinations.</p>
          </div>

          <div className="exam-filters">
            <input
              type="search"
              placeholder="Search exams..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as "All" | ExamStatus)}
            >
              <option value="All">All Status</option>
              <option value="UPCOMING">Upcoming</option>
              <option value="ONGOING">Ongoing</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="exam-table-wrapper">
          <table className="exam-table">
            <thead>
              <tr>
                <th>Exam Name</th>
                <th>Class</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Total Marks</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="exam-empty">
                    Loading examinations...
                  </td>
                </tr>
              ) : filteredExams.length > 0 ? (
                filteredExams.map((exam) => (
                  <tr key={exam.id}>
                    <td>{exam.name}</td>
                    <td>{exam.className} - {exam.section}</td>
                    <td>{exam.subject}</td>
                    <td>{exam.examDate}</td>
                    <td>{exam.totalMarks}</td>
                    <td>{exam.duration} mins</td>
                    <td>
                      <span className={`exam-status ${exam.status.toLowerCase()}`}>
                        {exam.status}
                      </span>
                    </td>
                    <td style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        className="exam-save-btn"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        onClick={() => handleOpenMarks(exam.id)}
                      >
                        Enter Marks
                      </button>
                      {canManageExamRow(exam) && (
                        <>
                          <button
                            type="button"
                            className="exam-add-btn"
                            style={{ padding: "6px 12px", fontSize: "12px" }}
                            onClick={() => handleEdit(exam)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="exam-delete-btn"
                            onClick={() => handleDelete(exam.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="exam-empty">
                    No examinations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ExamAssignmentManagement;
