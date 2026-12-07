import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Users,
  Search,
  AlertCircle,
  RefreshCw,
  GraduationCap,
  Phone,
  IdCard,
  Award,
  Sparkles,
  CalendarHeart,
  Pencil,
  Lock,
  ShieldAlert,
  X,
  Save,
  CheckCircle2,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  BookOpenCheck,
} from "lucide-react";

import type {
  ClassRepresentative,
  ClassStudent,
  RepresentativeRole,
  UpdateClassStudentPayload,
} from "../../types/Teacher";
import {
  assignClassRepresentative,
  getMyClassStudents,
  updateMyClassStudent,
} from "../../services/teacher";
import "./teachers.css";

type StudentFilterView =
  | "ALL"
  | "TOP_ATTENDANCE"
  | "LEAST_ATTENDANCE"
  | "TOP_EXAM"
  | "POOR_EXAM";

type StudentSortOption =
  | "NAME_ASC"
  | "NAME_DESC"
  | "ID_ASC"
  | "ID_DESC"
  | "GENDER_ASC"
  | "GENDER_DESC"
  | "ATTENDANCE_DESC"
  | "ATTENDANCE_ASC"
  | "EXAM_DESC"
  | "EXAM_ASC";

const REPRESENTATIVE_ROLES: {
  roleType: RepresentativeRole;
  label: string;
  description: string;
}[] = [
  {
    roleType: "CLASS_MONITOR",
    label: "Class Monitor",
    description: "Coordinates class discipline and communication",
  },
  {
    roleType: "ENVIRONMENTAL_CLEANING_MANAGER",
    label: "Environmental Cleaning Manager",
    description: "Oversees classroom cleanliness and green habits",
  },
  {
    roleType: "SOCIAL_ACTIVITIES_MANAGER",
    label: "Social Activities Manager",
    description: "Leads cultural, sports, and student activities",
  },
];

function getStudentsErrorMessage(err: unknown): string {
  return err instanceof Error
    ? err.message
    : "Cannot connect to backend server on port 8080.";
}

function getStudentDisplayName(student: ClassStudent): string {
  return (
    student.fullName ||
    `${student.firstName} ${student.lastName}`.trim() ||
    "—"
  );
}

function compareIdValues(a: ClassStudent, b: ClassStudent): number {
  const codeA = (a.idCardNumber || "").trim();
  const codeB = (b.idCardNumber || "").trim();
  const numA = Number(codeA);
  const numB = Number(codeB);
  if (codeA && codeB && !Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
    return numA - numB;
  }
  const codeCmp = codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: "base" });
  if (codeCmp !== 0) return codeCmp;
  return a.id - b.id;
}

function formatPercentage(value: number | null): string {
  return value !== null ? `${value.toFixed(1)}%` : "—";
}

function getRepresentativeIcon(roleType: RepresentativeRole) {
  if (roleType === "CLASS_MONITOR") return <Award size={18} />;
  if (roleType === "ENVIRONMENTAL_CLEANING_MANAGER") return <Sparkles size={18} />;
  return <CalendarHeart size={18} />;
}

function getRepresentativeBadgeClass(roleType: RepresentativeRole | null): string {
  if (roleType === "CLASS_MONITOR") return "monitor";
  if (roleType === "ENVIRONMENTAL_CLEANING_MANAGER") return "cleaning";
  if (roleType === "SOCIAL_ACTIVITIES_MANAGER") return "social";
  return "";
}

export default function TeacherClassStudents() {
  const [classTeacherFor, setClassTeacherFor] = useState("");
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [representatives, setRepresentatives] = useState<ClassRepresentative[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");
  const [filterView, setFilterView] = useState<StudentFilterView>("ALL");
  const [sortBy, setSortBy] = useState<StudentSortOption>("NAME_ASC");
  const [savingRepRole, setSavingRepRole] = useState<RepresentativeRole | null>(null);
  const [unlockedRepRole, setUnlockedRepRole] = useState<RepresentativeRole | null>(null);
  const [pendingPermissionRep, setPendingPermissionRep] = useState<ClassRepresentative | null>(null);

  // Edit Student Modal state
  const [editingStudent, setEditingStudent] = useState<ClassStudent | null>(null);
  const [savingStudent, setSavingStudent] = useState(false);
  const [editError, setEditError] = useState("");
  const [editForm, setEditForm] = useState<UpdateClassStudentPayload>({
    firstName: "",
    lastName: "",
    fatherName: "",
    motherName: "",
    dateOfBirth: "",
    gender: "Male",
    phoneNumber: "",
    address: "",
  });

  useEffect(() => {
    let cancelled = false;

    getMyClassStudents()
      .then((data) => {
        if (!cancelled) {
          setClassTeacherFor(data.classTeacherFor);
          setStudents(data.students);
          setRepresentatives(data.representatives);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setClassTeacherFor("");
          setStudents([]);
          setRepresentatives([]);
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
        setRepresentatives(data.representatives);
      })
      .catch((err) => {
        setClassTeacherFor("");
        setStudents([]);
        setRepresentatives([]);
        setError(getStudentsErrorMessage(err));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleAssignRepresentative = async (
    roleType: RepresentativeRole,
    rawStudentId: string
  ) => {
    setActionError("");
    setActionSuccess("");
    const studentId = rawStudentId ? Number(rawStudentId) : null;

    if (studentId !== null) {
      const targetStudent = students.find((s) => s.id === studentId);
      if (
        targetStudent?.representativeRole &&
        targetStudent.representativeRole !== roleType
      ) {
        setActionError(
          `${getStudentDisplayName(targetStudent)} is already an assigned representative (${targetStudent.representativeRoleLabel}). Please choose another student.`
        );
        return;
      }
    }

    setSavingRepRole(roleType);
    try {
      const updated = await assignClassRepresentative({ roleType, studentId });
      setClassTeacherFor(updated.classTeacherFor);
      setStudents(updated.students);
      setRepresentatives(updated.representatives);
      setUnlockedRepRole(null);
      const roleLabel =
        REPRESENTATIVE_ROLES.find((r) => r.roleType === roleType)?.label ?? roleType;
      if (studentId === null) {
        setActionSuccess(`${roleLabel} assignment cleared.`);
      } else {
        const chosen = updated.students.find((s) => s.id === studentId);
        setActionSuccess(
          `${chosen ? getStudentDisplayName(chosen) : "Student"} assigned as ${roleLabel}.`
        );
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update class representative."
      );
    } finally {
      setSavingRepRole(null);
    }
  };

  const handleOpenEditModal = (student: ClassStudent) => {
    setEditError("");
    setActionError("");
    setActionSuccess("");
    setEditingStudent(student);
    setEditForm({
      firstName: student.firstName || "",
      lastName: student.lastName || "",
      fatherName: student.fatherName || "",
      motherName: student.motherName || "",
      dateOfBirth: student.dateOfBirth || "",
      gender: student.gender || "Male",
      phoneNumber: student.phoneNumber || "",
      address: student.address || "",
    });
  };

  const handleCloseEditModal = () => {
    if (savingStudent) return;
    setEditingStudent(null);
    setEditError("");
  };

  const handleSaveStudentEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingStudent) return;

    setEditError("");
    setSavingStudent(true);
    try {
      const updatedStudent = await updateMyClassStudent(editingStudent.id, {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        fatherName: editForm.fatherName.trim(),
        motherName: editForm.motherName.trim(),
        dateOfBirth: editForm.dateOfBirth.trim(),
        gender: editForm.gender.trim(),
        phoneNumber: editForm.phoneNumber.trim(),
        address: editForm.address.trim(),
      });

      setStudents((prev) =>
        prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s))
      );
      setRepresentatives((prev) =>
        prev.map((rep) =>
          rep.studentId === updatedStudent.id
            ? { ...rep, studentName: getStudentDisplayName(updatedStudent) }
            : rep
        )
      );
      setEditingStudent(null);
      setActionSuccess(
        `Updated details for ${getStudentDisplayName(updatedStudent)}.`
      );
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update student details."
      );
    } finally {
      setSavingStudent(false);
    }
  };

  // Top 5 / Least 5 Attendance & Exam rankings (computed from backend stats)
  const attendanceRanked = useMemo(
    () =>
      students.filter(
        (s) => s.attendanceTotalDays > 0 && s.attendancePercentage !== null
      ),
    [students]
  );

  const top5Attendance = useMemo(
    () =>
      [...attendanceRanked]
        .sort(
          (a, b) =>
            (b.attendancePercentage ?? 0) - (a.attendancePercentage ?? 0) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
        )
        .slice(0, 5),
    [attendanceRanked]
  );

  const least5Attendance = useMemo(
    () =>
      [...attendanceRanked]
        .sort(
          (a, b) =>
            (a.attendancePercentage ?? 0) - (b.attendancePercentage ?? 0) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
        )
        .slice(0, 5),
    [attendanceRanked]
  );

  const examRanked = useMemo(
    () =>
      students.filter(
        (s) => s.examCount > 0 && s.examPercentage !== null
      ),
    [students]
  );

  const top5Exam = useMemo(
    () =>
      [...examRanked]
        .sort(
          (a, b) =>
            (b.examPercentage ?? 0) - (a.examPercentage ?? 0) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
        )
        .slice(0, 5),
    [examRanked]
  );

  const poor5Exam = useMemo(
    () =>
      [...examRanked]
        .sort(
          (a, b) =>
            (a.examPercentage ?? 0) - (b.examPercentage ?? 0) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
        )
        .slice(0, 5),
    [examRanked]
  );

  const viewStudents = useMemo(() => {
    if (filterView === "TOP_ATTENDANCE") return top5Attendance;
    if (filterView === "LEAST_ATTENDANCE") return least5Attendance;
    if (filterView === "TOP_EXAM") return top5Exam;
    if (filterView === "POOR_EXAM") return poor5Exam;
    return students;
  }, [filterView, least5Attendance, poor5Exam, students, top5Attendance, top5Exam]);

  const displayedStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = !query
      ? [...viewStudents]
      : viewStudents.filter((student) => {
          const name = getStudentDisplayName(student).toLowerCase();
          return (
            name.includes(query) ||
            (student.idCardNumber ?? "").toLowerCase().includes(query) ||
            (student.phoneNumber ?? "").toLowerCase().includes(query) ||
            (student.fatherName ?? "").toLowerCase().includes(query) ||
            (student.motherName ?? "").toLowerCase().includes(query) ||
            (student.representativeRoleLabel ?? "").toLowerCase().includes(query)
          );
        });

    if (filterView !== "ALL") {
      return filtered;
    }

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "ID_ASC":
          return compareIdValues(a, b);
        case "ID_DESC":
          return compareIdValues(b, a);
        case "NAME_DESC":
          return getStudentDisplayName(b).localeCompare(getStudentDisplayName(a));
        case "GENDER_ASC":
          return (
            (a.gender || "").localeCompare(b.gender || "") ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
          );
        case "GENDER_DESC":
          return (
            (b.gender || "").localeCompare(a.gender || "") ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
          );
        case "ATTENDANCE_DESC":
          return (
            (b.attendancePercentage ?? -1) - (a.attendancePercentage ?? -1) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
          );
        case "ATTENDANCE_ASC":
          return (
            (a.attendancePercentage ?? 999) - (b.attendancePercentage ?? 999) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
          );
        case "EXAM_DESC":
          return (
            (b.examPercentage ?? -1) - (a.examPercentage ?? -1) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
          );
        case "EXAM_ASC":
          return (
            (a.examPercentage ?? 999) - (b.examPercentage ?? 999) ||
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b))
          );
        case "NAME_ASC":
        default:
          return (
            getStudentDisplayName(a).localeCompare(getStudentDisplayName(b)) ||
            compareIdValues(a, b)
          );
      }
    });
  }, [filterView, search, sortBy, viewStudents]);

  const repByRoleMap = useMemo(() => {
    const map = new Map<RepresentativeRole, ClassRepresentative>();
    for (const rep of representatives) {
      map.set(rep.roleType, rep);
    }
    return map;
  }, [representatives]);

  return (
    <div className="teacher-home">
      <header className="teacher-home-header teacher-class-header">
        <div>
          <h2>My Class Students</h2>
          <p>
            {classTeacherFor
              ? `Manage students, class representatives, attendance & exam insights for ${classTeacherFor}`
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

      {actionSuccess && (
        <div className="teacher-status-banner success" role="status">
          <div className="teacher-status-message">
            <CheckCircle2 size={18} />
            <span>{actionSuccess}</span>
          </div>
        </div>
      )}

      {actionError && (
        <div className="teacher-status-banner error" role="alert">
          <div className="teacher-status-message">
            <AlertCircle size={18} />
            <span>{actionError}</span>
          </div>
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
        <>
          {/* Class Representatives Assignment Panel */}
          <section className="teacher-profile-card teacher-rep-section">
            <div className="teacher-rep-header">
              <div>
                <h3>Class Representatives</h3>
                <p>
                  Assign one student per role for Class {classTeacherFor} (saved to
                  class representatives table).
                </p>
              </div>
            </div>

            <div className="teacher-rep-grid">
              {REPRESENTATIVE_ROLES.map((roleConfig) => {
                const currentRep = repByRoleMap.get(roleConfig.roleType);
                const currentStudentId =
                  currentRep?.studentId != null ? String(currentRep.studentId) : "";
                const isSavingThis = savingRepRole === roleConfig.roleType;
                const isAssigned = currentRep?.studentId != null;
                const isUnlocked = unlockedRepRole === roleConfig.roleType;

                return (
                  <div className="teacher-rep-card" key={roleConfig.roleType}>
                    <div className="teacher-rep-card-top">
                      <span
                        className={`teacher-rep-icon ${getRepresentativeBadgeClass(roleConfig.roleType)}`}
                      >
                        {getRepresentativeIcon(roleConfig.roleType)}
                      </span>
                      <div>
                        <h4>{roleConfig.label}</h4>
                        <p>{roleConfig.description}</p>
                      </div>
                    </div>

                    <div className="teacher-rep-select-wrap">
                      <label htmlFor={`rep-${roleConfig.roleType}`}>
                        Assigned Student
                      </label>
                      {isAssigned && !isUnlocked ? (
                        <div className="teacher-rep-locked-row">
                          <div className="teacher-rep-locked-value">
                            <Lock size={14} />
                            <span>
                              {currentRep.studentName} (
                              {currentRep.idCardNumber || `#${currentRep.studentId}`})
                            </span>
                          </div>
                          <button
                            type="button"
                            className="teacher-rep-edit-btn"
                            onClick={() => {
                              setActionError("");
                              setActionSuccess("");
                              setPendingPermissionRep(currentRep);
                            }}
                          >
                            <Pencil size={13} />
                            <span>Edit</span>
                          </button>
                        </div>
                      ) : (
                        <div className="teacher-rep-edit-row">
                          <select
                            id={`rep-${roleConfig.roleType}`}
                            value={currentStudentId}
                            disabled={isSavingThis || students.length === 0}
                            onChange={(e) =>
                              void handleAssignRepresentative(
                                roleConfig.roleType,
                                e.target.value
                              )
                            }
                          >
                            <option value="">— Not Assigned —</option>
                            {students.map((student) => {
                              const otherRole =
                                student.representativeRole &&
                                student.representativeRole !== roleConfig.roleType
                                  ? ` (Already: ${student.representativeRoleLabel})`
                                  : "";
                              return (
                                <option key={student.id} value={String(student.id)}>
                                  {getStudentDisplayName(student)} (
                                  {student.idCardNumber || `#${student.id}`})
                                  {otherRole}
                                </option>
                              );
                            })}
                          </select>
                          {isUnlocked && (
                            <button
                              type="button"
                              className="teacher-rep-cancel-btn"
                              onClick={() => setUnlockedRepRole(null)}
                              disabled={isSavingThis}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Compact Performance & Attendance Summary Cards */}
          <section className="teacher-insight-grid">
            <button
              type="button"
              className={`teacher-insight-card ${filterView === "TOP_ATTENDANCE" ? "active" : ""}`}
              onClick={() =>
                setFilterView((prev) =>
                  prev === "TOP_ATTENDANCE" ? "ALL" : "TOP_ATTENDANCE"
                )
              }
            >
              <div className="teacher-insight-head">
                <span className="teacher-insight-icon good">
                  <TrendingUp size={18} />
                </span>
                <div>
                  <span className="teacher-insight-title">Top 5 Attendance</span>
                  <small>Best attendance records</small>
                </div>
              </div>
              {top5Attendance.length === 0 ? (
                <p className="teacher-insight-empty">No attendance records yet</p>
              ) : (
                <ul className="teacher-insight-list">
                  {top5Attendance.slice(0, 3).map((s) => (
                    <li key={s.id}>
                      <span>{getStudentDisplayName(s)}</span>
                      <strong>{formatPercentage(s.attendancePercentage)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </button>

            <button
              type="button"
              className={`teacher-insight-card ${filterView === "LEAST_ATTENDANCE" ? "active" : ""}`}
              onClick={() =>
                setFilterView((prev) =>
                  prev === "LEAST_ATTENDANCE" ? "ALL" : "LEAST_ATTENDANCE"
                )
              }
            >
              <div className="teacher-insight-head">
                <span className="teacher-insight-icon warn">
                  <TrendingDown size={18} />
                </span>
                <div>
                  <span className="teacher-insight-title">Least 5 Attendance</span>
                  <small>Needs attendance follow-up</small>
                </div>
              </div>
              {least5Attendance.length === 0 ? (
                <p className="teacher-insight-empty">No attendance records yet</p>
              ) : (
                <ul className="teacher-insight-list">
                  {least5Attendance.slice(0, 3).map((s) => (
                    <li key={s.id}>
                      <span>{getStudentDisplayName(s)}</span>
                      <strong>{formatPercentage(s.attendancePercentage)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </button>

            <button
              type="button"
              className={`teacher-insight-card ${filterView === "TOP_EXAM" ? "active" : ""}`}
              onClick={() =>
                setFilterView((prev) => (prev === "TOP_EXAM" ? "ALL" : "TOP_EXAM"))
              }
            >
              <div className="teacher-insight-head">
                <span className="teacher-insight-icon good">
                  <BookOpenCheck size={18} />
                </span>
                <div>
                  <span className="teacher-insight-title">Top 5 Exam Performance</span>
                  <small>Highest overall exam %</small>
                </div>
              </div>
              {top5Exam.length === 0 ? (
                <p className="teacher-insight-empty">No exam marks entered yet</p>
              ) : (
                <ul className="teacher-insight-list">
                  {top5Exam.slice(0, 3).map((s) => (
                    <li key={s.id}>
                      <span>{getStudentDisplayName(s)}</span>
                      <strong>{formatPercentage(s.examPercentage)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </button>

            <button
              type="button"
              className={`teacher-insight-card ${filterView === "POOR_EXAM" ? "active" : ""}`}
              onClick={() =>
                setFilterView((prev) => (prev === "POOR_EXAM" ? "ALL" : "POOR_EXAM"))
              }
            >
              <div className="teacher-insight-head">
                <span className="teacher-insight-icon warn">
                  <AlertCircle size={18} />
                </span>
                <div>
                  <span className="teacher-insight-title">Poor 5 Exam Performance</span>
                  <small>Students needing academic support</small>
                </div>
              </div>
              {poor5Exam.length === 0 ? (
                <p className="teacher-insight-empty">No exam marks entered yet</p>
              ) : (
                <ul className="teacher-insight-list">
                  {poor5Exam.slice(0, 3).map((s) => (
                    <li key={s.id}>
                      <span>{getStudentDisplayName(s)}</span>
                      <strong>{formatPercentage(s.examPercentage)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </button>
          </section>

          {/* Student List + Quick Filter Tabs + Sort + Edit */}
          <section className="teacher-profile-card">
            <div className="teacher-filter-tabs" role="tablist" aria-label="Student performance filters">
              {(
                [
                  { id: "ALL", label: `All Students (${students.length})` },
                  { id: "TOP_ATTENDANCE", label: "Top 5 Attendance" },
                  { id: "LEAST_ATTENDANCE", label: "Least 5 Attendance" },
                  { id: "TOP_EXAM", label: "Top 5 Exam" },
                  { id: "POOR_EXAM", label: "Poor 5 Exam" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filterView === tab.id}
                  className={`teacher-filter-tab ${filterView === tab.id ? "active" : ""}`}
                  onClick={() => setFilterView(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="teacher-class-toolbar">
              <div className="teacher-class-count">
                <Users size={18} />
                <span>
                  Showing <strong>{displayedStudents.length}</strong> of{" "}
                  <strong>{viewStudents.length}</strong> students
                </span>
              </div>

              <div className="teacher-toolbar-controls">
                <div className="teacher-class-search">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder="Search by name, ID card, parent, role, or phone..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                {filterView === "ALL" && (
                  <div className="teacher-sort-wrap">
                    <ArrowUpDown size={15} />
                    <select
                      aria-label="Sort students"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as StudentSortOption)}
                    >
                      <option value="NAME_ASC">Alphabetical (A → Z)</option>
                      <option value="NAME_DESC">Alphabetical (Z → A)</option>
                      <option value="ID_ASC">Student ID (Low → High)</option>
                      <option value="ID_DESC">Student ID (High → Low)</option>
                      <option value="GENDER_ASC">Gender (Female → Male)</option>
                      <option value="GENDER_DESC">Gender (Male → Female)</option>
                      <option value="ATTENDANCE_DESC">Attendance (High → Low)</option>
                      <option value="ATTENDANCE_ASC">Attendance (Low → High)</option>
                      <option value="EXAM_DESC">Exam Performance (High → Low)</option>
                      <option value="EXAM_ASC">Exam Performance (Low → High)</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {displayedStudents.length === 0 ? (
              <div className="teacher-empty-inline">
                <Users size={28} />
                <p>
                  {students.length === 0
                    ? `No students found for ${classTeacherFor} yet.`
                    : filterView !== "ALL" && viewStudents.length === 0
                      ? "No attendance or exam data recorded yet for this filter."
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
                      <th>Attendance</th>
                      <th>Exam %</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedStudents.map((student, index) => (
                      <tr key={student.id}>
                        <td>{index + 1}</td>
                        <td>
                          <span className="teacher-id-badge">
                            <IdCard size={13} />
                            {student.idCardNumber || "—"}
                          </span>
                        </td>
                        <td className="teacher-student-name">
                          <div>{getStudentDisplayName(student)}</div>
                          {student.representativeRoleLabel && (
                            <span
                              className={`teacher-role-badge ${getRepresentativeBadgeClass(student.representativeRole)}`}
                            >
                              {student.representativeRoleLabel}
                            </span>
                          )}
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
                        <td>
                          {student.attendancePercentage !== null ? (
                            <span className="teacher-metric-cell">
                              <strong>
                                {formatPercentage(student.attendancePercentage)}
                              </strong>
                              <small>
                                {student.attendancePresentDays}/
                                {student.attendanceTotalDays}
                              </small>
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {student.examPercentage !== null ? (
                            <span className="teacher-metric-cell">
                              <strong>
                                {formatPercentage(student.examPercentage)}
                              </strong>
                              <small>
                                {student.examCount}{" "}
                                {student.examCount === 1 ? "exam" : "exams"}
                              </small>
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="teacher-row-edit-btn"
                            onClick={() => handleOpenEditModal(student)}
                          >
                            <Pencil size={13} />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Permission to Edit Class Representative Modal */}
      {pendingPermissionRep && (
        <div
          className="teacher-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rep-permission-modal-title"
        >
          <div className="teacher-modal-card teacher-permission-modal">
            <div className="teacher-modal-header">
              <div className="teacher-permission-title">
                <span className="teacher-permission-icon">
                  <ShieldAlert size={20} />
                </span>
                <div>
                  <h3 id="rep-permission-modal-title">
                    Permission to Edit Representative
                  </h3>
                  <p>{pendingPermissionRep.roleLabel}</p>
                </div>
              </div>
              <button
                type="button"
                className="teacher-modal-close"
                aria-label="Close permission dialog"
                onClick={() => setPendingPermissionRep(null)}
              >
                <X size={18} />
              </button>
            </div>

            <p className="teacher-permission-body">
              <strong>{pendingPermissionRep.studentName}</strong> (
              {pendingPermissionRep.idCardNumber ||
                `#${pendingPermissionRep.studentId}`}
              ) is already assigned as{" "}
              <strong>{pendingPermissionRep.roleLabel}</strong>. Do you want to
              unlock and edit this representative assignment?
            </p>

            <div className="teacher-edit-actions">
              <button
                type="button"
                className="teacher-cancel-btn"
                onClick={() => setPendingPermissionRep(null)}
              >
                <X size={15} />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                className="teacher-save-btn"
                onClick={() => {
                  setUnlockedRepRole(pendingPermissionRep.roleType);
                  setPendingPermissionRep(null);
                }}
              >
                <Pencil size={15} />
                <span>Yes, Allow Edit</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Details Modal */}
      {editingStudent && (
        <div
          className="teacher-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-student-modal-title"
        >
          <div className="teacher-modal-card">
            <div className="teacher-modal-header">
              <div>
                <h3 id="edit-student-modal-title">Edit Student Details</h3>
                <p>
                  ID Card: <strong>{editingStudent.idCardNumber || "—"}</strong> •
                  Class: <strong>{editingStudent.studentClass || classTeacherFor}</strong>
                </p>
              </div>
              <button
                type="button"
                className="teacher-modal-close"
                aria-label="Close modal"
                onClick={handleCloseEditModal}
                disabled={savingStudent}
              >
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="teacher-status-banner error" role="alert">
                <div className="teacher-status-message">
                  <AlertCircle size={18} />
                  <span>{editError}</span>
                </div>
              </div>
            )}

            <form className="teacher-modal-form" onSubmit={handleSaveStudentEdit}>
              <div className="teacher-edit-grid">
                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-first-name">First Name *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-first-name"
                      type="text"
                      value={editForm.firstName}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          firstName: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-last-name">Last Name *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-last-name"
                      type="text"
                      value={editForm.lastName}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          lastName: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-gender">Gender *</label>
                  <select
                    id="edit-student-gender"
                    className="teacher-modal-select"
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        gender: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-dob">Date of Birth *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-dob"
                      type="date"
                      value={editForm.dateOfBirth}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          dateOfBirth: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-father">Father Name *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-father"
                      type="text"
                      value={editForm.fatherName}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          fatherName: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-mother">Mother Name *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-mother"
                      type="text"
                      value={editForm.motherName}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          motherName: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="teacher-edit-field">
                  <label htmlFor="edit-student-phone">Phone Number *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-phone"
                      type="tel"
                      value={editForm.phoneNumber}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          phoneNumber: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="teacher-edit-field teacher-modal-full">
                  <label htmlFor="edit-student-address">Address *</label>
                  <div className="teacher-input-wrap">
                    <input
                      id="edit-student-address"
                      type="text"
                      value={editForm.address}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="teacher-edit-actions">
                <button
                  type="button"
                  className="teacher-cancel-btn"
                  onClick={handleCloseEditModal}
                  disabled={savingStudent}
                >
                  <X size={15} />
                  <span>Cancel</span>
                </button>

                <button
                  type="submit"
                  className="teacher-save-btn"
                  disabled={savingStudent}
                >
                  <Save size={15} />
                  <span>{savingStudent ? "Saving..." : "Save Student Details"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
