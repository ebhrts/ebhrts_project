
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Mail,
  Phone,
  Users,
  BookOpen,
  Pencil,
  Trash2,
} from "lucide-react";

import type { Teacher } from "../../types/Teacher";
import { deleteTeacher, getTeachers } from "../../services/teacher";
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

function TeacherDirectory({
  teachers,
  onDeleteTeacher,
}: TeacherDirectoryProps) {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [fetchedTeachers, setFetchedTeachers] = useState<Teacher[] | null>(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getTeachers()
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setFetchedTeachers(data);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const teacherList = fetchedTeachers ?? teachers;

  const filteredTeachers = useMemo(() => {
    return teacherList.filter((teacher) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        teacher.fullName.toLowerCase().includes(searchText) ||
        teacher.employeeCode.toLowerCase().includes(searchText);

      const relatedSubjects =
        subjectGroups[selectedSubject] ?? [selectedSubject];

      const matchesSubject =
        selectedSubject === "All" ||
        teacher.subjects.some((subject) =>
          relatedSubjects.includes(subject)
        );

      return matchesSearch && matchesSubject;
    });
  }, [teacherList, search, selectedSubject]);

  const handleDelete = async (teacher: Teacher) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacher.fullName}?`
    );

    if (!confirmed) return;

    setDeleteError("");
    try {
      await deleteTeacher(teacher.id);
      setFetchedTeachers((prev) =>
        prev ? prev.filter((item) => item.id !== teacher.id) : prev
      );
      onDeleteTeacher(teacher.id);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete teacher."
      );
    }
  };

  return (
    <div className="teacher-page">
      <div className="teacher-header">
        <div>
          <h1>Teacher Directory</h1>
          <p>Manage your school's teachers and teaching assignments.</p>
        </div>

        <button
          className="add-teacher-btn"
          onClick={() => navigate("/admin/teachers/new")}
        >
          <Plus size={18} />
          Add Teacher
        </button>
      </div>

      <div className="teacher-summary">
        <div className="summary-icon">
          <Users size={22} />
        </div>
        <div>
          <span>Total Teachers</span>
          <h2>{teacherList.length}</h2>
        </div>
      </div>

      <div className="teacher-filters">
        <div className="teacher-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by teacher name or employee ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={selectedSubject}
          onChange={(event) => setSelectedSubject(event.target.value)}
        >
          <option value="All">All Subjects</option>
          {subjectFilters.map((subject) => (
            <option value={subject} key={subject}>
              {subject}
            </option>
          ))}
        </select>
      </div>

      <div className="teacher-results">
        Showing {filteredTeachers.length} of {teacherList.length} teachers
      </div>

      {deleteError && <p className="form-error">{deleteError}</p>}

      <div className="teacher-grid">
        {filteredTeachers.length > 0 ? (
          filteredTeachers.map((teacher) => (
            <div className="teacher-card" key={teacher.id}>
              <div className="teacher-card-header">
                <div className="teacher-avatar">
                  {teacher.fullName.charAt(0).toUpperCase()}
                </div>

                <div className="teacher-identity">
                  <h3>{teacher.fullName}</h3>
                  <p>{teacher.employeeCode}</p>
                </div>
              </div>

              <p className="teacher-qualification">
                {teacher.qualification}
              </p>

              <div className="teacher-info-section">
                <div className="info-heading">
                  <BookOpen size={15} />
                  Subjects
                </div>

                <div className="assignment-tags">
                  {teacher.subjects.map((subject) => (
                    <span className="assignment-tag" key={subject}>
                      {subject}
                    </span>
                  ))}
                </div>
              </div>

              {teacher.classTeacherFor && (
                <div className="class-teacher-label">
                  Class Teacher: {teacher.classTeacherFor}
                </div>
              )}

              <div className="teacher-contact">
                <p>
                  <Mail size={15} />
                  {teacher.email}
                </p>
                <p>
                  <Phone size={15} />
                  {teacher.phone}
                </p>
              </div>

              <button
                className="view-profile-btn"
                onClick={() =>
                  navigate(`/admin/teachers/${teacher.id}`)
                }
              >
                View Profile
              </button>

              <div className="teacher-card-actions">
                <button
                  className="edit-action-btn"
                  onClick={() =>
                    navigate(`/admin/teachers/${teacher.id}/edit`)
                  }
                >
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  className="delete-action-btn"
                  onClick={() => handleDelete(teacher)}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="no-teachers">
            <Users size={35} />
            <h3>No teachers found</h3>
            <p>Try changing your search or filter options.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeacherDirectory;
