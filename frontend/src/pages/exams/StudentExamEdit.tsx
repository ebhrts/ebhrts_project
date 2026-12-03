import React, { useState } from "react";
import type { Exam, ExamStatus } from "../../types/exam";
import "./exams.css";

const ExamAssignmentManagement: React.FC = () => {
  const [exams, setExams] = useState<Exam[]>([]);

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

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm({
      name: "",
      className: "10",
      section: "A",
      subject: "",
      examDate: "",
      totalMarks: "50",
      duration: "60",
    });
    setEditingId(null);
  };

  const handleAddExam = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (editingId !== null) {
      setExams((previous) =>
        previous.map((exam) =>
          exam.id === editingId
            ? {
                ...exam,
                ...form,
                totalMarks: Number(form.totalMarks),
                duration: Number(form.duration),
              }
            : exam
        )
      );
    } else {
      const newExam: Exam = {
        id: Date.now(),
        ...form,
        totalMarks: Number(form.totalMarks),
        duration: Number(form.duration),
        status: "UPCOMING",
      };
      setExams((previous) => [...previous, newExam]);
    }

    resetForm();
    setShowForm(false);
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

  const handleDelete = (id: number) => {
    if (window.confirm("Are you sure you want to delete this exam?")) {
      setExams((previous) => previous.filter((exam) => exam.id !== id));
    }
  };

  const filteredExams = exams.filter((exam) => {
    const matchesSearch =
      exam.name.toLowerCase().includes(search.toLowerCase()) ||
      exam.subject.toLowerCase().includes(search.toLowerCase()) ||
      exam.className.includes(search);

    const matchesStatus =
      filterStatus === "All" || exam.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="exam-management-page">
      <div className="exam-page-header">
        <div>
          <h1>Exam Management</h1>
          <p>Create, schedule and manage examinations for your classes.</p>
        </div>

        <button
          className="exam-add-btn"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "Close Form" : "+ Create New Exam"}
        </button>
      </div>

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
          <h2>Create Examination</h2>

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
                  value={form.className}
                  onChange={handleChange}
                >
                  {["6", "7", "8", "9", "10"].map((item) => (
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
                  value={form.section}
                  onChange={handleChange}
                >
                  {["A", "B", "C", "D"].map((item) => (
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
                  <option value="Computer Science">Computer Science</option>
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
              <button type="button" className="exam-cancel-btn" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="exam-save-btn">
                Create Exam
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
              {filteredExams.length > 0 ? (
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