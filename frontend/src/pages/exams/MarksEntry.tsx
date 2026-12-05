
import React, { useEffect, useState } from "react";
import type { Exam } from "../../types/exam";
import "./exams.css";

const API_URL = "http://localhost:8080/api/exams";

const MarksEntry: React.FC = () => {
    const [exams, setExams] = useState<Exam[]>([]);
    const [selectedExamId, setSelectedExamId] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Fetch examinations from backend
    useEffect(() => {
        const fetchExams = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(API_URL);

                if (!response.ok) {
                    throw new Error("Unable to load examinations");
                }

                const data: Exam[] = await response.json();
                setExams(data);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchExams();
    }, []);

    const selectedExam = exams.find(
        (exam) => String(exam.id) === selectedExamId
    );

    return (
        <div className="exam-management-page">

            {/* Header */}
            <div className="exam-page-header">
                <div>
                    <h1>Marks Entry</h1>
                    <p>Enter and manage student examination marks</p>
                </div>
            </div>

            {/* Exam Selection */}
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
                                }}
                            >
                                <option value="">Choose an exam</option>

                                {exams.map((exam) => (
                                    <option
                                        key={exam.id}
                                        value={exam.id}
                                    >
                                        {exam.name} - Class {exam.className} (
                                        {exam.section})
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

            {/* Selected Exam Details */}
            {selectedExam && (
                <div className="exam-list-card">

                    <div className="exam-list-header">
                        <div>
                            <h2>Student Marks</h2>
                            <p>
                                Class {selectedExam.className} - Section{" "}
                                {selectedExam.section} | {selectedExam.subject}
                            </p>
                        </div>
                    </div>

                    {/* Empty Student State */}
                    <div style={{
                        textAlign: "center",
                        padding: "40px 20px"
                    }}>
                        <h3>No Student Records Available</h3>

                        <p style={{
                            color: "#7b8798",
                            marginTop: "10px"
                        }}>
                            Student records will appear here once the Student
                            Admission module is connected.
                        </p>

                        <p style={{
                            color: "#7b8798",
                            marginTop: "8px"
                        }}>
                            You can select an examination and view its details.
                            Marks entry will be enabled after student integration.
                        </p>
                    </div>

                </div>
            )}

            {/* Error Message */}
            {error && (
                <p style={{
                    color: "#d14343",
                    marginTop: "15px"
                }}>
                    {error}
                </p>
            )}

            {/* No Exams */}
            {!loading && exams.length === 0 && !error && (
                <div className="exam-list-card">
                    No examinations available. Please create an exam first.
                </div>
            )}

        </div>
    );
};

export default MarksEntry;
