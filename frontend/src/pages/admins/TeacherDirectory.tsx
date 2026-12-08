
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

import type { Teacher } from "../../types/Teacher";
import { getTeachers, deleteTeacher } from "../../services/teacher";
import { getAllClassTimetables } from "../../services/timetableApi";
import "./admins.css";

interface TeacherDirectoryProps {
  teachers: Teacher[];
  onDeleteTeacher: (id: number) => void;
}

const subjectFilters = [
  "Telugu",
  "Hindi",
  "English",
  "Mathematics",
  "Science",
  "Social Studies",
  "Games",
];

const subjectGroups: Record<string, string[]> = {
  Science: ["Physics", "Chemistry", "Biology"],
  "Social Studies": ["History", "Geography", "Economics"],
};

const classOptions = ["6th", "7th", "8th", "9th", "10th"];

function TeacherDirectory({
  teachers,
  onDeleteTeacher,
}: TeacherDirectoryProps) {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedClassTeacher, setSelectedClassTeacher] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [fetchedTeachers, setFetchedTeachers] = useState<Teacher[] | null>(null);
  const [classTeachersMap, setClassTeachersMap] = useState<Record<string, Set<string>>>({});
  const teacherList = fetchedTeachers ?? teachers;

  useEffect(() => {
    getTeachers()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setFetchedTeachers(data);
        }
      })
      .catch(() => {});

    getAllClassTimetables()
      .then((timetables) => {
        if (!Array.isArray(timetables)) return;
        const map: Record<string, Set<string>> = {};
        timetables.forEach((tt) => {
          const names = new Set<string>();
          tt.days?.forEach((day) => {
            day.periods?.forEach((period) => {
              if (period.teacherName) {
                names.add(period.teacherName.trim().toLowerCase());
              }
            });
          });
          map[tt.className] = names;
        });
        setClassTeachersMap(map);
      })
      .catch(() => {});
  }, []);

  const filteredTeachers = useMemo(() => {
    return teacherList.filter((teacher) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        teacher.fullName.toLowerCase().includes(searchText) ||
        teacher.employeeCode.toLowerCase().includes(searchText);

      const relatedSubjects =
        subjectGroups[selectedSubject] ?? [selectedSubject];

      const matchesSubject =
        selectedSubject === "All" ||
        teacher.subjects.some((subject) =>
          relatedSubjects.includes(subject)
        );

      const matchesClassTeacher =
        selectedClassTeacher === "All" ||
        (selectedClassTeacher === "Assigned" && Boolean(teacher.classTeacherFor)) ||
        (selectedClassTeacher === "Not Assigned" && !teacher.classTeacherFor) ||
        Boolean(
          classTeachersMap[selectedClassTeacher]?.has(
            teacher.fullName.trim().toLowerCase()
          )
        );

      return matchesSearch && matchesSubject && matchesClassTeacher;
    });
  }, [teacherList, search, selectedSubject, selectedClassTeacher, classTeachersMap]);

  const totalPages = Math.max(1, Math.ceil(filteredTeachers.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedSubject, selectedClassTeacher]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedTeachers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredTeachers.slice(start, start + PAGE_SIZE);
  }, [filteredTeachers, currentPage]);

  const handleDelete = async (teacher: Teacher) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacher.fullName}?`
    );

    if (confirmed) {
      try {
        await deleteTeacher(teacher.id);
        setFetchedTeachers((prev) =>
          (prev ?? teachers).filter((t) => t.id !== teacher.id)
        );
        onDeleteTeacher(teacher.id);
      } catch (err) {
        alert(err instanceof Error ? err.message : "Failed to delete teacher");
      }
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Teacher Directory</h1>
          <p className="page-subtitle">
            Manage your school&apos;s teachers and teaching assignments.
          </p>
        </div>

        <button
          type="button"
          className="add-teacher-btn"
          onClick={() => navigate("/admin/teachers/new")}
        >
          <Plus size={18} />
          Add Teacher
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
            placeholder="Search by teacher name or employee ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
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
            aria-label="Filter by Subject"
            value={selectedSubject}
            onChange={(event) => setSelectedSubject(event.target.value)}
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
            <option value="All">All Subjects</option>
            {subjectFilters.map((subject) => (
              <option value={subject} key={subject}>
                {subject}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Class Teacher"
            value={selectedClassTeacher}
            onChange={(event) => setSelectedClassTeacher(event.target.value)}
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
            <option value="All">All Class Teachers</option>
            <option value="Assigned">Assigned</option>
            <option value="Not Assigned">Not Assigned</option>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Teacher Name</th>
                <th>Subject(s)</th>
                <th>Class Teacher</th>
                <th>Phone</th>
                <th style={{ textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTeachers.length > 0 ? (
                paginatedTeachers.map((teacher) => (
                    <tr key={teacher.id}>
                      <td>{teacher.employeeCode || "—"}</td>
                      <td>{teacher.fullName}</td>
                      <td>
                        {teacher.subjects && teacher.subjects.length > 0
                          ? teacher.subjects.join(", ")
                          : "—"}
                      </td>
                      <td>{teacher.classTeacherFor ? teacher.classTeacherFor.replace(/\s+A$/i, "") : "—"}</td>
                      <td>{teacher.phone || "—"}</td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                          }}
                        >
                          <button
                            type="button"
                            className="edit-action-btn"
                            title="View Profile"
                            aria-label="View Profile"
                            onClick={() =>
                              navigate(`/admin/teachers/${teacher.id}`)
                            }
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "6px",
                            }}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            className="edit-action-btn"
                            title="Edit Teacher"
                            aria-label="Edit Teacher"
                            onClick={() =>
                              navigate(`/admin/teachers/${teacher.id}/edit`)
                            }
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "6px",
                            }}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="delete-action-btn"
                            title="Delete Teacher"
                            aria-label="Delete Teacher"
                            onClick={() => handleDelete(teacher)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "6px",
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-table-state">
                    No teachers found. Try changing your search or filter options.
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
          {filteredTeachers.length === 0
            ? "Showing 0 teachers"
            : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                currentPage * PAGE_SIZE,
                filteredTeachers.length
              )} of ${filteredTeachers.length} teachers`}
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
                  border:
                    page === currentPage
                      ? "1px solid #4f46e5"
                      : "1px solid #e2e8f0",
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
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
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
    </div>
  );
}

export default TeacherDirectory;
