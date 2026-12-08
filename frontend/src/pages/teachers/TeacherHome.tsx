
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  GraduationCap,
  UserRound,
  Mail,
  Phone,
  BadgeCheck,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Pencil,
  Save,
  X,
  CheckCircle2,
  Lock,
} from "lucide-react";

import type {
  ClassStudent,
  Teacher,
  TeacherSelfUpdatePayload,
} from "../../types/Teacher";
import {
  getCurrentTeacher,
  getMyClassStudents,
  updateCurrentTeacher,
} from "../../services/teacher";
import "./teachers.css";

const emptyTeacher: Teacher = {
  id: 0,
  employeeCode: "",
  fullName: "",
  email: "",
  phone: "",
  qualification: "",
  subjects: [],
  classTeacherFor: "",
  password: "",
};

function getLoadErrorMessage(err: unknown): string {
  return err instanceof Error
    ? err.message
    : "Cannot connect to backend server on port 8080.";
}

export default function TeacherHome() {
  const [teacher, setTeacher] = useState<Teacher>(emptyTeacher);
  const [classStudents, setClassStudents] = useState<ClassStudent[]>([]);
  const [classStudentsLoading, setClassStudentsLoading] = useState(true);
  const [classStudentsError, setClassStudentsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [editForm, setEditForm] = useState<TeacherSelfUpdatePayload>({
    email: "",
    phone: "",
    qualification: "",
    newPassword: "",
  });

  const applyTeacherDashboardLoad = (
    isCancelled: () => boolean
  ) => {
    getCurrentTeacher()
      .then(async (teacherData) => {
        if (isCancelled()) return;
        setTeacher(teacherData);
        setError("");
        const hasAssignedClass = Boolean(teacherData.classTeacherFor?.trim());
        if (!hasAssignedClass) {
          setClassStudents([]);
          setClassStudentsError("");
          setClassStudentsLoading(false);
          return;
        }
        setClassStudentsLoading(true);
        setClassStudentsError("");
        try {
          const classData = await getMyClassStudents();
          if (!isCancelled()) {
            setClassStudents(Array.isArray(classData.students) ? classData.students : []);
          }
        } catch (classErr) {
          if (!isCancelled()) {
            setClassStudents([]);
            setClassStudentsError(getLoadErrorMessage(classErr));
          }
        } finally {
          if (!isCancelled()) {
            setClassStudentsLoading(false);
          }
        }
      })
      .catch((err) => {
        if (!isCancelled()) {
          setTeacher(emptyTeacher);
          setClassStudents([]);
          setClassStudentsError("");
          setClassStudentsLoading(false);
          setError(getLoadErrorMessage(err));
        }
      })
      .finally(() => {
        if (!isCancelled()) {
          setLoading(false);
        }
      });
  };

  useEffect(() => {
    let cancelled = false;
    applyTeacherDashboardLoad(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setClassStudentsLoading(true);
    setError("");
    setClassStudentsError("");
    applyTeacherDashboardLoad(() => false);
  };

  const handleStartEdit = () => {
    setSaveError("");
    setSaveSuccess("");
    setEditForm({
      email: teacher.email || "",
      phone: teacher.phone || "",
      qualification: teacher.qualification || "",
      newPassword: "",
    });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setSaveError("");
    setIsEditing(false);
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError("");
    setSaveSuccess("");

    if (!editForm.email.trim() || !editForm.phone.trim() || !editForm.qualification.trim()) {
      setSaveError("Email, phone number, and qualification are required.");
      return;
    }

    if (editForm.newPassword && editForm.newPassword.length < 8) {
      setSaveError("New password must be at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCurrentTeacher({
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        qualification: editForm.qualification.trim(),
        newPassword: editForm.newPassword?.trim() ? editForm.newPassword : undefined,
      });
      setTeacher(updated);
      setIsEditing(false);
      setSaveSuccess(
        editForm.newPassword?.trim()
          ? "Profile and password updated successfully."
          : "Profile updated successfully."
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  const firstName = teacher.fullName ? teacher.fullName.trim().split(/\s+/)[0] : "";

  return (
    <div className="teacher-home">
      <header className="teacher-home-header">
        <div>
          <h2>Teacher Dashboard</h2>
          <p>Your personal teaching workspace</p>
        </div>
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
          <span>Loading your teacher profile...</span>
        </div>
      )}

      <section className="teacher-welcome">
        <div>
          <p className="teacher-home-date">{today}</p>
          <h1>
            {greeting}{firstName ? `, ${firstName}` : ""}!
          </h1>
          <p>Welcome back to your teacher dashboard.</p>
        </div>

        <div className="teacher-welcome-icon">
          <GraduationCap size={48} />
        </div>
      </section>

      <section className="teacher-summary-grid">
        <div className="teacher-summary-card">
          <div className="teacher-summary-icon blue">
            <BadgeCheck size={23} />
          </div>
          <div>
            <span>Employee Code</span>
            <h2>{teacher.employeeCode || "—"}</h2>
          </div>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon green">
            <BookOpen size={23} />
          </div>
          <div>
            <span>Teaching Subjects</span>
            <h2>{teacher.subjects.length}</h2>
          </div>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon purple">
            <Users size={23} />
          </div>
          <div>
            <span>Class Teacher For</span>
            <h2>{teacher.classTeacherFor || "Not assigned"}</h2>
          </div>
        </div>
      </section>

      <section className="teacher-profile-card">
        <div className="teacher-profile-heading teacher-profile-heading-row">
          <div className="teacher-profile-title-group">
            <div className="teacher-home-avatar">
              <UserRound size={30} />
            </div>

            <div>
              <h2>{teacher.fullName || (loading ? "Loading..." : "Teacher")}</h2>
              <p>Teacher Profile</p>
            </div>
          </div>

          {!loading && !error && teacher.id > 0 && !isEditing && (
            <button
              type="button"
              className="teacher-edit-btn"
              onClick={handleStartEdit}
            >
              <Pencil size={15} />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {saveSuccess && (
          <div className="teacher-status-banner success" role="status">
            <div className="teacher-status-message">
              <CheckCircle2 size={18} />
              <span>{saveSuccess}</span>
            </div>
          </div>
        )}

        {saveError && (
          <div className="teacher-status-banner error" role="alert">
            <div className="teacher-status-message">
              <AlertCircle size={18} />
              <span>{saveError}</span>
            </div>
          </div>
        )}

        {isEditing ? (
          <form className="teacher-edit-form" onSubmit={handleSaveProfile}>
            <p className="teacher-edit-note">
              You can update your contact details, qualification, and password.
              Employee code, name, subjects, and class assignment are managed by
              the admin.
            </p>

            <div className="teacher-edit-grid">
              <div className="teacher-edit-field">
                <label htmlFor="teacher-email">Email Address *</label>
                <div className="teacher-input-wrap">
                  <Mail size={16} />
                  <input
                    id="teacher-email"
                    type="email"
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="teacher-edit-field">
                <label htmlFor="teacher-phone">Phone Number *</label>
                <div className="teacher-input-wrap">
                  <Phone size={16} />
                  <input
                    id="teacher-phone"
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="teacher-edit-field">
                <label htmlFor="teacher-qualification">Qualification *</label>
                <div className="teacher-input-wrap">
                  <GraduationCap size={16} />
                  <input
                    id="teacher-qualification"
                    type="text"
                    value={editForm.qualification}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        qualification: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="teacher-edit-field">
                <label htmlFor="teacher-new-password">
                  New Password (optional)
                </label>
                <div className="teacher-input-wrap">
                  <Lock size={16} />
                  <input
                    id="teacher-new-password"
                    type="password"
                    placeholder="Leave blank to keep current password"
                    value={editForm.newPassword ?? ""}
                    minLength={8}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="teacher-edit-actions">
              <button
                type="button"
                className="teacher-cancel-btn"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                <X size={15} />
                <span>Cancel</span>
              </button>

              <button
                type="submit"
                className="teacher-save-btn"
                disabled={saving}
              >
                <Save size={15} />
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="teacher-profile-details">
            <div className="teacher-profile-item">
              <UserRound size={19} />
              <div>
                <span>Full Name</span>
                <strong>{teacher.fullName || "—"}</strong>
              </div>
            </div>

            <div className="teacher-profile-item">
              <BadgeCheck size={19} />
              <div>
                <span>Employee Code</span>
                <strong>{teacher.employeeCode || "—"}</strong>
              </div>
            </div>

            <div className="teacher-profile-item">
              <Mail size={19} />
              <div>
                <span>Email Address</span>
                <strong>{teacher.email || "—"}</strong>
              </div>
            </div>

            <div className="teacher-profile-item">
              <Phone size={19} />
              <div>
                <span>Phone Number</span>
                <strong>{teacher.phone || "—"}</strong>
              </div>
            </div>

            <div className="teacher-profile-item">
              <GraduationCap size={19} />
              <div>
                <span>Qualification</span>
                <strong>{teacher.qualification || "—"}</strong>
              </div>
            </div>

            <div className="teacher-profile-item">
              <Users size={19} />
              <div>
                <span>Class Teacher For</span>
                <strong>{teacher.classTeacherFor || "Not assigned"}</strong>
              </div>
            </div>

            <div className="teacher-profile-item teacher-profile-subjects">
              <BookOpen size={19} />
              <div>
                <span>Teaching Subjects</span>
                <div className="teacher-subject-list">
                  {teacher.subjects.length > 0 ? (
                    teacher.subjects.map((subject) => (
                      <span className="teacher-subject-chip" key={subject}>
                        {subject}
                      </span>
                    ))
                  ) : (
                    <strong>Not assigned</strong>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="teacher-profile-card teacher-class-preview">
        <div className="teacher-class-preview-header">
          <div>
            <h2>My Class Students</h2>
            <p>
              {teacher.classTeacherFor
                ? `Class Teacher For: ${teacher.classTeacherFor} (${classStudents.length} ${classStudents.length === 1 ? "student" : "students"})`
                : "No class assigned yet"}
            </p>
          </div>

          {teacher.classTeacherFor && (
            <Link to="/teacher/students" className="teacher-view-all-link">
              <span>View Full Class List</span>
              <ArrowRight size={16} />
            </Link>
          )}
        </div>

        {!teacher.classTeacherFor ? (
          <p className="teacher-muted-note">
            You are not currently assigned as a class teacher.
          </p>
        ) : classStudentsLoading ? (
          <p className="teacher-muted-note">
            Loading students for {teacher.classTeacherFor}...
          </p>
        ) : classStudentsError ? (
          <p className="teacher-muted-note" role="alert">
            {classStudentsError}
          </p>
        ) : classStudents.length === 0 ? (
          <p className="teacher-muted-note">
            No students enrolled in {teacher.classTeacherFor} yet.
          </p>
        ) : (
          <div className="teacher-students-table-wrap">
            <table className="teacher-students-table">
              <thead>
                <tr>
                  <th>ID Card</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Gender</th>
                  <th>Phone</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.slice(0, 5).map((student) => (
                  <tr key={student.id}>
                    <td>{student.idCardNumber || "—"}</td>
                    <td className="teacher-student-name">
                      {student.fullName ||
                        `${student.firstName} ${student.lastName}`.trim() ||
                        "—"}
                    </td>
                    <td>{student.studentClass || "—"}</td>
                    <td>{student.gender || "—"}</td>
                    <td>{student.phoneNumber || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="teacher-home-footer">
        SchoolHub Teacher Portal
      </footer>
    </div>
  );
}
