import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, GraduationCap, UserPlus } from "lucide-react";
import type { Student } from "../../types/student";
import { approveAdmission, getAdmissions } from "../../services/admin";
import "./admins.css";

export const StudentDirectory: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [approvingId, setApprovingId] = useState<string | number | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    getAdmissions()
      .then((data) => {
        if (Array.isArray(data)) setStudents(data);
      })
      .catch(() => {
        // Backend endpoint may not be implemented yet
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((s) => {
      const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
      return (
        fullName.includes(query) ||
        String(s.idCardNumber || "").includes(query) ||
        String(s.id || "").includes(query)
      );
    });
  }, [students, search]);

  const handleApprove = async (id: string | number | undefined) => {
    if (!id) return;
    setApprovingId(id);
    setActionMessage(null);
    try {
      const updated = await approveAdmission(id);
      setStudents((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: updated?.status || "Approved" } : s
        )
      );
      setActionMessage("Admission approved and student record created.");
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Failed to approve admission."
      );
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Profiles</h1>
          <p className="page-subtitle">
            View and manage enrolled student records.
          </p>
        </div>

        <button
          type="button"
          className="add-teacher-btn"
          onClick={() => navigate("/admin/admission-form")}
        >
          <UserPlus size={18} />
          New Admission
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by student name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {actionMessage && (
        <div
          style={{
            marginBottom: "14px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#eef2ff",
            border: "1px solid #c7d2fe",
            color: "#312e81",
            fontSize: "13.5px",
            fontWeight: 500,
          }}
        >
          {actionMessage}
        </div>
      )}

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID Card No.</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Gender</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-table-state">
                    Loading student records...
                  </td>
                </tr>
              ) : filteredStudents.length > 0 ? (
                filteredStudents.map((student, index) => {
                  const isApproved =
                    (student.status || "").toLowerCase() === "approved";
                  return (
                    <tr key={student.id ?? index}>
                      <td>{student.idCardNumber || student.id || "—"}</td>
                      <td>
                        {student.firstName} {student.lastName}
                      </td>
                      <td>{student.studentClass || "—"}</td>
                      <td>{student.gender || "—"}</td>
                      <td>{student.phoneNumber || "—"}</td>
                      <td>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 10px",
                            borderRadius: "9999px",
                            fontSize: "12px",
                            fontWeight: 600,
                            background: isApproved ? "#dcfce7" : "#fef3c7",
                            color: isApproved ? "#166534" : "#92400e",
                          }}
                        >
                          {student.status || "Pending"}
                        </span>
                      </td>
                      <td>
                        {isApproved ? (
                          <span style={{ color: "#166534", fontSize: "13px", fontWeight: 600 }}>
                            Student Created
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={approvingId === student.id}
                            onClick={() => handleApprove(student.id)}
                            style={{
                              padding: "6px 12px",
                              borderRadius: "6px",
                              border: "none",
                              background: "#4f46e5",
                              color: "#ffffff",
                              fontSize: "12.5px",
                              fontWeight: 600,
                              cursor: approvingId === student.id ? "not-allowed" : "pointer",
                              opacity: approvingId === student.id ? 0.6 : 1,
                            }}
                          >
                            {approvingId === student.id ? "Approving..." : "Approve"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-table-state">
                    <GraduationCap
                      size={32}
                      style={{ margin: "0 auto 8px", color: "#94a3b8" }}
                    />
                    <p>No student records found</p>
                    <span>
                      Student profiles will appear here once admissions are
                      saved in the database.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="table-footer-meta">
        <span>
          Showing {filteredStudents.length} of {students.length} students
        </span>
      </div>
    </div>
  );
};

export default StudentDirectory;
