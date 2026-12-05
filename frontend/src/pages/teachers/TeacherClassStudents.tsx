import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  AlertCircle,
  RefreshCw,
  GraduationCap,
  Phone,
  IdCard,
} from "lucide-react";

import type { ClassStudent } from "../../types/Teacher";
import { getMyClassStudents } from "../../services/teacher";
import "./teachers.css";

function getStudentsErrorMessage(err: unknown): string {
  return err instanceof Error
    ? err.message
    : "Cannot connect to backend server on port 8080.";
}

export default function TeacherClassStudents() {
  const [classTeacherFor, setClassTeacherFor] = useState("");
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    getMyClassStudents()
      .then((data) => {
        if (!cancelled) {
          setClassTeacherFor(data.classTeacherFor);
          setStudents(data.students);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setClassTeacherFor("");
          setStudents([]);
          setError(getStudentsErrorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    getMyClassStudents()
      .then((data) => {
        setClassTeacherFor(data.classTeacherFor);
        setStudents(data.students);
      })
      .catch((err) => {
        setClassTeacherFor("");
        setStudents([]);
        setError(getStudentsErrorMessage(err));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) => {
      const name = (student.fullName || `${student.firstName} ${student.lastName}`).toLowerCase();
      return (
        name.includes(query) ||
        (student.idCardNumber ?? "").toLowerCase().includes(query) ||
        (student.phoneNumber ?? "").toLowerCase().includes(query) ||
        (student.fatherName ?? "").toLowerCase().includes(query) ||
        (student.motherName ?? "").toLowerCase().includes(query)
      );
    });
  }, [students, search]);

  return (
    <div className="teacher-home">
      <header className="teacher-home-header teacher-class-header">
        <div>
          <h2>My Class Students</h2>
          <p>
            {classTeacherFor
              ? `Students enrolled in your assigned class (${classTeacherFor})`
              : "Students assigned to your class teacher section"}
          </p>
        </div>

        {classTeacherFor && (
          <div className="teacher-class-pill">
            <GraduationCap size={18} />
            <span>Class: {classTeacherFor}</span>
          </div>
        )}
      </header>

      {error && (
        <div className="teacher-status-banner error" role="alert">
          <div className="teacher-status-message">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="teacher-retry-btn"
            onClick={handleRetry}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="teacher-status-banner loading" role="status">
          <span>Loading class students...</span>
        </div>
      )}

      {!loading && !error && !classTeacherFor && (
        <section className="teacher-empty-card">
          <Users size={36} />
          <h3>No Class Assigned</h3>
          <p>
            You are not currently assigned as a class teacher. Ask the
            administrator to assign a class to your profile.
          </p>
        </section>
      )}

      {!loading && !error && classTeacherFor && (
        <section className="teacher-profile-card">
          <div className="teacher-class-toolbar">
            <div className="teacher-class-count">
              <Users size={18} />
              <span>
                Showing <strong>{filteredStudents.length}</strong> of{" "}
                <strong>{students.length}</strong> students
              </span>
            </div>

            <div className="teacher-class-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by name, ID card, parent, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="teacher-empty-inline">
              <Users size={28} />
              <p>
                {students.length === 0
                  ? `No students found for ${classTeacherFor} yet.`
                  : "No students match your search."}
              </p>
            </div>
          ) : (
            <div className="teacher-students-table-wrap">
              <table className="teacher-students-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>ID Card</th>
                    <th>Student Name</th>
                    <th>Class</th>
                    <th>Gender</th>
                    <th>DOB</th>
                    <th>Parent / Guardian</th>
                    <th>Phone</th>
                    <th>Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student, index) => (
                    <tr key={student.id}>
                      <td>{index + 1}</td>
                      <td>
                        <span className="teacher-id-badge">
                          <IdCard size={13} />
                          {student.idCardNumber || "—"}
                        </span>
                      </td>
                      <td className="teacher-student-name">
                        {student.fullName ||
                          `${student.firstName} ${student.lastName}`.trim() ||
                          "—"}
                      </td>
                      <td>{student.studentClass || "—"}</td>
                      <td>{student.gender || "—"}</td>
                      <td>{student.dateOfBirth || "—"}</td>
                      <td>
                        {student.fatherName || student.motherName || "—"}
                      </td>
                      <td>
                        <span className="teacher-phone-cell">
                          <Phone size={13} />
                          {student.phoneNumber || "—"}
                        </span>
                      </td>
                      <td className="teacher-address-cell">
                        {student.address || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
