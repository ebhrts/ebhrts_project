import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, GraduationCap, UserPlus } from "lucide-react";
import type { Student } from "../../types/student";
import { getAuthHeaders } from "../../services/authService";
import "./admins.css";

export const StudentDirectory: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("http://localhost:8080/api/students", {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : []))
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

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID Card No.</th>
                <th>Student Name</th>
                <th>Gender</th>
                <th>Phone</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="empty-table-state">
                    Loading student records...
                  </td>
                </tr>
              ) : filteredStudents.length > 0 ? (
                filteredStudents.map((student, index) => (
                  <tr key={student.id ?? index}>
                    <td>{student.idCardNumber || student.id || "—"}</td>
                    <td>
                      {student.firstName} {student.lastName}
                    </td>
                    <td>{student.gender || "—"}</td>
                    <td>{student.phoneNumber || "—"}</td>
                    <td>
                      {student.id !== undefined && (
                        <button
                          type="button"
                          className="edit-action-btn"
                          onClick={() =>
                            navigate(`/admin/students/${student.id}`)
                          }
                        >
                          View Profile
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty-table-state">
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
