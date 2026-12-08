import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, GraduationCap, UserPlus, Eye, Pencil, Trash2, X, ArrowUpDown, ArrowUpAZ, ArrowDownZA, ArrowUp01, ArrowDown10 } from "lucide-react";
import type { Student } from "../../types/student";
import { getAdmissionsPage, updateAdmission, deleteAdmission, approveAdmission } from "../../services/admin";
import "./admins.css";

export const StudentDirectory: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("All");
  const [selectedGender, setSelectedGender] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<string>("id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const PAGE_SIZE = 10;

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const renderSortIcon = (field: string) => {
    if (sortBy !== field) {
      return <ArrowUpDown size={14} style={{ opacity: 0.55 }} />;
    }
    if (field === "idCardNumber") {
      return sortDir === "asc" ? <ArrowUp01 size={14} /> : <ArrowDown10 size={14} />;
    }
    return sortDir === "asc" ? <ArrowUpAZ size={14} /> : <ArrowDownZA size={14} />;
  };
  const [approvingId, setApprovingId] = useState<string | number | null>(null);
  const [viewStudent, setViewStudent] = useState<Student | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    fatherName: "",
    motherName: "",
    dateOfBirth: "",
    gender: "",
    idCardNumber: "",
    password: "",
    phoneNumber: "",
    address: "",
    studentClass: "",
  });

  useEffect(() => {
    setLoading(true);
    getAdmissionsPage({
      page: currentPage - 1,
      size: PAGE_SIZE,
      search: search.trim() || undefined,
      studentClass: selectedClass !== "All" ? selectedClass : undefined,
      gender: selectedGender !== "All" ? selectedGender : undefined,
      status: selectedStatus !== "All" ? selectedStatus : undefined,
      sortBy,
      sortDir,
    })
      .then((data) => {
        setStudents(Array.isArray(data.content) ? data.content : []);
        setTotalElements(data.totalElements ?? 0);
        setTotalPages(Math.max(1, data.totalPages ?? 1));
      })
      .catch(() => {
        // Backend endpoint may not be implemented yet
      })
      .finally(() => {
        setLoading(false);
      });
  }, [currentPage, search, selectedClass, selectedGender, selectedStatus, sortBy, sortDir]);

  const classOptions = useMemo(() => {
    const classes = new Set<string>();
    students.forEach((s) => {
      if (s.studentClass) classes.add(s.studentClass);
    });
    return Array.from(classes).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((s) => {
      const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
      const matchesSearch =
        !query ||
        fullName.includes(query) ||
        String(s.idCardNumber || "").toLowerCase().includes(query) ||
        String(s.id || "").toLowerCase().includes(query);

      const matchesClass =
        selectedClass === "All" || s.studentClass === selectedClass;

      const matchesGender =
        selectedGender === "All" ||
        (s.gender || "").toLowerCase() === selectedGender.toLowerCase();

      const statusText = (s as Student & { status?: string }).status || "Pending";
      const matchesStatus =
        selectedStatus === "All" ||
        statusText.toLowerCase() === selectedStatus.toLowerCase();

      return matchesSearch && matchesClass && matchesGender && matchesStatus;
    });
  }, [students, search, selectedClass, selectedGender, selectedStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedClass, selectedGender, selectedStatus]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedStudents = students;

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

      <div
        className="toolbar"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div
          className="search-box"
          style={{
            flex: "0 0 48%",
            maxWidth: "48%",
            minWidth: "240px",
          }}
        >
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by student name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flex: "1 1 auto",
            justifyContent: "flex-end",
            flexWrap: "wrap",
          }}
        >
          <select
            aria-label="Filter by Class"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              background: "#fff",
              fontSize: "14px",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <option value="All">All Classes</option>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Gender"
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              background: "#fff",
              fontSize: "14px",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <option value="All">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>

          <select
            aria-label="Filter by Status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              background: "#fff",
              fontSize: "14px",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleSort("idCardNumber")} style={{ cursor: "pointer", userSelect: "none" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    ID Card No. {renderSortIcon("idCardNumber")}
                  </span>
                </th>
                <th onClick={() => handleSort("firstName")} style={{ cursor: "pointer", userSelect: "none" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    Student Name {renderSortIcon("firstName")}
                  </span>
                </th>
                <th>Class</th>
                <th>Gender</th>
                <th>Phone</th>
                <th>Status</th>
                <th style={{ textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-table-state">
                    Loading student records...
                  </td>
                </tr>
              ) : paginatedStudents.length > 0 ? (
                paginatedStudents.map((student, index) => {
                  const statusText = (student as Student & { status?: string }).status || "Pending";
                  const isApproved = statusText.toLowerCase() === "approved";
                  const isRejected = statusText.toLowerCase() === "rejected";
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
                          background: isApproved ? "#dcfce7" : isRejected ? "#fee2e2" : "#fef3c7",
                          color: isApproved ? "#166534" : isRejected ? "#991b1b" : "#92400e",
                        }}
                      >
                        {statusText}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center", justifyContent: "center" }}>
                        {!isApproved && !isRejected && (
                          <>
                            <button
                              type="button"
                              disabled={approvingId === student.id}
                              onClick={async () => {
                                if (!student.id) return;
                                setApprovingId(student.id);
                                try {
                                  const updated = await approveAdmission(student.id);
                                  setStudents((prev) =>
                                    prev.map((s) =>
                                      s.id === student.id ? { ...s, status: updated?.status || "Approved" } : s
                                    )
                                  );
                                } catch (err) {
                                  alert(err instanceof Error ? err.message : "Failed to approve admission");
                                } finally {
                                  setApprovingId(null);
                                }
                              }}
                              style={{
                                padding: "5px 10px",
                                borderRadius: "6px",
                                border: "none",
                                background: "#16a34a",
                                color: "#ffffff",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: approvingId === student.id ? "not-allowed" : "pointer",
                                opacity: approvingId === student.id ? 0.6 : 1,
                              }}
                            >
                              {approvingId === student.id ? "Approving..." : "Approve"}
                            </button>
                            <button
                              type="button"
                              disabled={approvingId === student.id}
                              onClick={async () => {
                                if (!student.id) return;
                                if (!window.confirm(`Reject ${student.firstName} ${student.lastName}? This will delete their admission record.`)) return;
                                setApprovingId(student.id);
                                try {
                                  await deleteAdmission(student.id);
                                  setStudents((prev) =>
                                    prev.map((s) =>
                                      s.id === student.id ? { ...s, status: "Rejected" } : s
                                    )
                                  );
                                } catch (err) {
                                  alert(err instanceof Error ? err.message : "Failed to reject admission");
                                } finally {
                                  setApprovingId(null);
                                }
                              }}
                              style={{
                                padding: "5px 10px",
                                borderRadius: "6px",
                                border: "none",
                                background: "#dc2626",
                                color: "#ffffff",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: approvingId === student.id ? "not-allowed" : "pointer",
                                opacity: approvingId === student.id ? 0.6 : 1,
                              }}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="edit-action-btn"
                          title="View Student"
                          aria-label="View Student"
                          onClick={() => setViewStudent(student)}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "6px" }}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          className="edit-action-btn"
                          title="Edit Student"
                          aria-label="Edit Student"
                          onClick={() => {
                            setEditStudent(student);
                            setShowPassword(false);
                            setEditForm({
                              firstName: student.firstName || "",
                              lastName: student.lastName || "",
                              fatherName: student.fatherName || "",
                              motherName: student.motherName || "",
                              dateOfBirth: student.dateOfBirth || "",
                              gender: student.gender || "",
                              idCardNumber: String(student.idCardNumber || ""),
                              password: (student as Student & { password?: string }).password || "",
                              phoneNumber: String(student.phoneNumber || ""),
                              address: student.address || "",
                              studentClass: student.studentClass || "6th",
                            });
                          }}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "6px" }}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="edit-action-btn"
                          title="Delete Student"
                          aria-label="Delete Student"
                          onClick={async () => {
                            if (!student.id) return;
                            if (!window.confirm(`Delete ${student.firstName} ${student.lastName}?`)) return;
                            try {
                              await deleteAdmission(student.id);
                              setStudents((prev) => prev.filter((s) => s.id !== student.id));
                            } catch (err) {
                              alert(err instanceof Error ? err.message : "Failed to delete student");
                            }
                          }}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "6px", color: "#dc2626" }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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

      <div
        className="table-footer-meta"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
        }}
      >
        <span>
          {totalElements === 0
            ? "Showing 0 students"
            : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                currentPage * PAGE_SIZE,
                totalElements
              )} of ${totalElements} students`}
        </span>

        {totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
                background: currentPage === 1 ? "#f8fafc" : "#ffffff",
                color: currentPage === 1 ? "#94a3b8" : "#334155",
                fontSize: "13px",
                fontWeight: 500,
                cursor: currentPage === 1 ? "not-allowed" : "pointer",
              }}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                style={{
                  padding: "6px 11px",
                  borderRadius: "6px",
                  border: page === currentPage ? "1px solid #4f46e5" : "1px solid #e2e8f0",
                  background: page === currentPage ? "#4f46e5" : "#ffffff",
                  color: page === currentPage ? "#ffffff" : "#334155",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
                background: currentPage === totalPages ? "#f8fafc" : "#ffffff",
                color: currentPage === totalPages ? "#94a3b8" : "#334155",
                fontSize: "13px",
                fontWeight: 500,
                cursor: currentPage === totalPages ? "not-allowed" : "pointer",
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {viewStudent && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
        >
          <div style={{ background: "#fff", borderRadius: "12px", padding: "24px", width: "90%", maxWidth: "520px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ margin: 0, fontSize: "18px" }}>Student Details</h2>
              <button type="button" onClick={() => setViewStudent(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "14px" }}>
              <div><strong>ID Card No:</strong> {viewStudent.idCardNumber}</div>
              <div><strong>Name:</strong> {viewStudent.firstName} {viewStudent.lastName}</div>
              <div><strong>Father Name:</strong> {viewStudent.fatherName}</div>
              <div><strong>Mother Name:</strong> {viewStudent.motherName}</div>
              <div><strong>DOB:</strong> {viewStudent.dateOfBirth}</div>
              <div><strong>Gender:</strong> {viewStudent.gender}</div>
              <div><strong>Class:</strong> {viewStudent.studentClass || "—"}</div>
              <div><strong>Phone:</strong> {viewStudent.phoneNumber}</div>
              <div><strong>Address:</strong> {viewStudent.address}</div>
            </div>
          </div>
        </div>
      )}

      {editStudent && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editStudent.id) return;
              try {
                const updated = await updateAdmission(editStudent.id, editForm);
                setStudents((prev) => prev.map((s) => (s.id === editStudent.id ? updated : s)));
                setEditStudent(null);
              } catch (err) {
                alert(err instanceof Error ? err.message : "Failed to update student");
              }
            }}
            style={{ background: "#fff", borderRadius: "12px", padding: "24px", width: "90%", maxWidth: "560px", maxHeight: "90vh", overflowY: "auto" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ margin: 0, fontSize: "18px" }}>Edit Student</h2>
              <button type="button" onClick={() => setEditStudent(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <input className="form-input" placeholder="First Name" value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} required />
              <input className="form-input" placeholder="Last Name" value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} required />
              <input className="form-input" placeholder="Father Name" value={editForm.fatherName} onChange={(e) => setEditForm({ ...editForm, fatherName: e.target.value })} required />
              <input className="form-input" placeholder="Mother Name" value={editForm.motherName} onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })} required />
              <input className="form-input" type="date" value={editForm.dateOfBirth} onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })} required />
              <select className="form-input" value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })} required>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              <input className="form-input" placeholder="ID Card Number" value={editForm.idCardNumber} onChange={(e) => setEditForm({ ...editForm, idCardNumber: e.target.value })} required />
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  required
                />
                <button type="button" className="edit-action-btn" onClick={() => setShowPassword((p) => !p)}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input className="form-input" placeholder="Phone Number" value={editForm.phoneNumber} onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })} required />
              <input className="form-input" placeholder="Address" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} required />
              <select className="form-input" value={editForm.studentClass} onChange={(e) => setEditForm({ ...editForm, studentClass: e.target.value })} required>
                <option value="">Select Class</option>
                <option value="6th">6th</option>
                <option value="7th">7th</option>
                <option value="8th">8th</option>
                <option value="9th">9th</option>
                <option value="10th">10th</option>
              </select>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "18px" }}>
              <button type="button" className="edit-action-btn" onClick={() => setEditStudent(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Changes</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default StudentDirectory;
