
import React, { useEffect, useState } from "react";
import type { Exam, ExamStatus } from "../../types/exam";
import { getAuthHeaders } from "../../services/authService";
import "./exams.css";

const API_URL = "http://localhost:8080/api/exams";

const ExamAssignmentManagement: React.FC = () => {
    const [exams, setExams] = useState<Exam[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("ALL");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const initialForm = {
        name: "",
        className: "10",
        section: "A",
        subject: "",
        examDate: "",
        totalMarks: "50",
        duration: "60",
    };

    const [form, setForm] = useState(initialForm);

    // Fetch all exams
    const fetchExams = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(API_URL, {
                method: "GET",
                headers: getAuthHeaders(),
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || "Unable to fetch exams");
            }

            const data: Exam[] = await response.json();
            setExams(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExams();
    }, []);

    // Handle form changes
    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    // Reset form
    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
        setShowForm(false);
    };

    // Add or update exam
    const handleAddExam = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        const existingExam = exams.find(
            (exam) => exam.id === editingId
        );

        const examData = {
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
            setError("");

            const response = await fetch(
                editingId ? `${API_URL}/${editingId}` : API_URL,
                {
                    method: editingId ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...getAuthHeaders(),
                    },
                    body: JSON.stringify(examData),
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || "Unable to save exam");
            }

            await fetchExams();
            resetForm();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to save exam"
            );
        }
    };

    // Edit exam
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

    // Delete exam
    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this exam?")) {
            return;
        }

        try {
            setError("");

            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE",
                headers: getAuthHeaders(),
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || "Unable to delete exam");
            }

            await fetchExams();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to delete exam"
            );
        }
    };

    // Search and status filtering
    const filteredExams = exams.filter((exam) => {
        const matchesSearch =
            exam.name.toLowerCase().includes(search.toLowerCase()) ||
            exam.subject.toLowerCase().includes(search.toLowerCase()) ||
            exam.className.toLowerCase().includes(search.toLowerCase());

        const matchesStatus =
            filterStatus === "ALL" || exam.status === filterStatus;

        return matchesSearch && matchesStatus;
    });

    // Exam statistics
    const upcomingCount = exams.filter(
        (exam) => exam.status === "UPCOMING"
    ).length;

    const ongoingCount = exams.filter(
        (exam) => exam.status === "ONGOING"
    ).length;

    const completedCount = exams.filter(
        (exam) => exam.status === "COMPLETED"
    ).length;

    return (
        <div className="exam-management-page">

            {/* Page Header */}
            <div className="exam-page-header">
                <div>
                    <h1>Exam Management</h1>
                    <p>Create, manage and track examinations</p>
                </div>

                <button
                    className="exam-add-btn"
                    onClick={() => {
                        setEditingId(null);
                        setForm(initialForm);
                        setShowForm(true);
                    }}
                >
                    + Add Exam
                </button>
            </div>

            {error && (
                <p style={{ color: "red" }}>{error}</p>
            )}

            {/* Statistics */}
            <div className="exam-stats">
                <div className="exam-stat-card">
                    <span>Total Exams</span>
                    <h2>{exams.length}</h2>
                </div>

                <div className="exam-stat-card">
                    <span>Upcoming Exams</span>
                    <h2>{upcomingCount}</h2>
                </div>

                <div className="exam-stat-card">
                    <span>Ongoing Exams</span>
                    <h2>{ongoingCount}</h2>
                </div>

                <div className="exam-stat-card">
                    <span>Completed Exams</span>
                    <h2>{completedCount}</h2>
                </div>
            </div>

            {/* Add / Edit Form */}
            {showForm && (
                <div className="exam-form-card">
                    <h2>{editingId ? "Edit Exam" : "Add New Exam"}</h2>

                    <form onSubmit={handleAddExam}>
                        <div className="exam-form-grid">

                            <div className="exam-form-group">
                                <label>Exam Name</label>
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Enter exam name"
                                    required
                                />
                            </div>

                            <div className="exam-form-group">
                                <label>Class</label>
                                <input
                                    name="className"
                                    value={form.className}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="exam-form-group">
                                <label>Section</label>
                                <input
                                    name="section"
                                    value={form.section}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="exam-form-group">
                                <label>Subject</label>
                                <input
                                    name="subject"
                                    value={form.subject}
                                    onChange={handleChange}
                                    placeholder="Enter subject"
                                    required
                                />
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
                                    value={form.totalMarks}
                                    onChange={handleChange}
                                    min="1"
                                    required
                                />
                            </div>

                            <div className="exam-form-group">
                                <label>Duration (minutes)</label>
                                <input
                                    type="number"
                                    name="duration"
                                    value={form.duration}
                                    onChange={handleChange}
                                    min="1"
                                    required
                                />
                            </div>

                        </div>

                        <div className="exam-form-actions">
                            <button
                                type="button"
                                className="exam-cancel-btn"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="exam-save-btn"
                            >
                                {editingId ? "Update Exam" : "Save Exam"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Exam List */}
            <div className="exam-list-card">

                <div className="exam-list-header">
                    <div>
                        <h2>Examination List</h2>
                        <p>View and manage all examinations</p>
                    </div>

                    <div className="exam-filters">
                        <input
                            type="text"
                            placeholder="Search exams..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                        >
                            <option value="ALL">All Status</option>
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
                                <th>Section</th>
                                <th>Subject</th>
                                <th>Date</th>
                                <th>Total Marks</th>
                                <th>Duration</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={9} className="exam-empty">
                                        Loading exams...
                                    </td>
                                </tr>
                            ) : filteredExams.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="exam-empty">
                                        No exams found
                                    </td>
                                </tr>
                            ) : (
                                filteredExams.map((exam) => (
                                    <tr key={exam.id}>
                                        <td>{exam.name}</td>
                                        <td>{exam.className}</td>
                                        <td>{exam.section}</td>
                                        <td>{exam.subject}</td>
                                        <td>{exam.examDate}</td>
                                        <td>{exam.totalMarks}</td>
                                        <td>{exam.duration} min</td>

                                        <td>
                                            <span
                                                className={`exam-status ${
                                                    exam.status === "COMPLETED"
                                                        ? "completed"
                                                        : exam.status === "ONGOING"
                                                        ? "scheduled"
                                                        : "upcoming"
                                                }`}
                                            >
                                                {exam.status}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className="exam-cancel-btn"
                                                onClick={() => handleEdit(exam)}
                                            >
                                                Edit
                                            </button>

                                            {" "}

                                            <button
                                                className="exam-delete-btn"
                                                onClick={() => handleDelete(exam.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ExamAssignmentManagement;
