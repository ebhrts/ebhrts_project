import { useEffect, useState, type FormEvent } from "react";
import { Award, Lock, Pencil, X } from "lucide-react";
import { getAuthHeaders } from "../../services/authService";
import { updateCurrentStudentProfile } from "../../services/studentService";
import StudentFeeConcernsSection from "../fees/StudentFeeConcernsSection";
import type { StudentHomeData, UpdateStudentProfilePayload } from "../../types/student";

const emptyStudent: StudentHomeData = {
  firstName: "",
  lastName: "",
  dob: "",
  gender: "",
  father: "",
  mother: "",
  phone: "",
  address: "",
  idNumber: "",
  studentClass: "",
  classTeacherName: "Not Assigned",
  representativeRole: "",
};

const emptyEditForm: UpdateStudentProfilePayload = {
  firstName: "",
  lastName: "",
  phone: "",
  father: "",
  mother: "",
  dob: "",
  gender: "",
  address: "",
};

function getTodayIsoDate(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

export default function StudentHome() {
  const [student, setStudent] = useState<StudentHomeData>(emptyStudent);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<UpdateStudentProfilePayload>(emptyEditForm);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    let active = true;

    fetch("http://localhost:8080/api/students/me", {
      headers: getAuthHeaders(),
    })
      .then(async (res) => {
        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          throw new Error(
            errBody?.message || `Failed to load student profile (${res.status})`
          );
        }
        return res.json();
      })
      .then((data) => {
        if (active && data) {
          setStudent({
            ...emptyStudent,
            ...data,
            classTeacherName: data.classTeacherName || "Not Assigned",
          });
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your student profile."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const fullName = `${student.firstName} ${student.lastName}`.trim();
  const classTeacherDisplay = student.classTeacherName?.trim() || "Not Assigned";
  const todayIso = getTodayIsoDate();

  const openEditModal = () => {
    setEditError("");
    setProfileSuccess("");
    setEditForm({
      firstName: student.firstName || "",
      lastName: student.lastName || "",
      phone: student.phone || "",
      father: student.father || "",
      mother: student.mother || "",
      dob: student.dob || "",
      gender: student.gender || "",
      address: student.address || "",
    });
    setIsEditOpen(true);
  };

  const handleCancelEdit = () => {
    if (savingProfile) return;
    setIsEditOpen(false);
    setEditError("");
  };

  const validateEditForm = (form: UpdateStudentProfilePayload): string | null => {
    if (!form.firstName.trim()) return "First Name is required.";
    if (!form.lastName.trim()) return "Last Name is required.";
    if (!form.phone.trim()) return "Phone Number is required.";

    if (!/^[+]?[0-9\s-]{10,20}$/.test(form.phone.trim())) {
      return "Please enter a valid Phone Number (10 to 15 digits).";
    }
    const digitCount = form.phone.replace(/\D/g, "").length;
    if (digitCount < 10 || digitCount > 15) {
      return "Phone Number must contain between 10 and 15 digits.";
    }

    if (!form.father.trim()) return "Father's Name is required.";
    if (!form.mother.trim()) return "Mother's Name is required.";
    if (!form.dob.trim()) return "Date of Birth is required.";
    if (form.dob > todayIso) return "Date of Birth cannot be in the future.";
    if (!["Male", "Female", "Other"].includes(form.gender)) {
      return "Please select a valid Gender.";
    }
    if (!form.address.trim()) return "Address is required.";
    return null;
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setEditError("");

    const validationMessage = validateEditForm(editForm);
    if (validationMessage) {
      setEditError(validationMessage);
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateCurrentStudentProfile({
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        phone: editForm.phone.trim(),
        father: editForm.father.trim(),
        mother: editForm.mother.trim(),
        dob: editForm.dob.trim(),
        gender: editForm.gender,
        address: editForm.address.trim(),
      });

      setStudent({
        ...emptyStudent,
        ...updated,
        classTeacherName: updated.classTeacherName || "Not Assigned",
      });
      setIsEditOpen(false);
      setProfileSuccess("Personal details updated successfully.");
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Unable to update student details."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setPasswordError("Please fill in current password, new password, and confirm password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and re-entered password do not match.");
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch("http://localhost:8080/api/students/me/password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || (data && data.success === false)) {
        throw new Error(data?.message || `Failed to update password (${res.status})`);
      }

      setPasswordSuccess(data?.message || "Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Unable to update password."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="student-page">
      <h1>Student Dashboard</h1>
      <p className="student-welcome">
        {student.firstName ? `Welcome back, ${student.firstName}!` : "Welcome back!"}
      </p>

      {error && (
        <div
          role="alert"
          style={{
            marginBottom: "20px",
            padding: "12px 16px",
            borderRadius: "10px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: "14px",
          }}
        >
          {error}
        </div>
      )}

      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-avatar">
          {student.firstName ? student.firstName.charAt(0).toUpperCase() : "S"}
        </div>

        <div className="profile-details">
          <div className="profile-name-row">
            <h2>{loading ? "Loading profile..." : fullName || "Student"}</h2>
            {student.representativeRole && (
              <span className="profile-role-badge">
                <Award size={14} />
                <span>{student.representativeRole}</span>
              </span>
            )}
          </div>
          <p>
            {student.studentClass ? `Class: ${student.studentClass}` : "Student Profile"}
            {" | "}
            Class Teacher: {classTeacherDisplay}
          </p>
          <span className="profile-id">
            ID: {student.idNumber || "—"}
          </span>
        </div>
      </div>

      {/* Student Information */}
      <div className="student-info-section">
        <div className="info-section-header">
          <h2>Personal Information</h2>
          <button
            type="button"
            className="profile-edit-btn"
            onClick={openEditModal}
            disabled={loading || !!error}
          >
            <Pencil size={15} />
            <span>Edit</span>
          </button>
        </div>

        {profileSuccess && (
          <div className="password-alert password-alert-success" role="status">
            {profileSuccess}
          </div>
        )}

        <div className="info-grid">
          <div className="info-item">
            <span>First Name</span>
            <strong>{student.firstName || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Last Name</span>
            <strong>{student.lastName || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Date of Birth</span>
            <strong>{student.dob || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Gender</span>
            <strong>{student.gender || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Father&apos;s Name</span>
            <strong>{student.father || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Mother&apos;s Name</span>
            <strong>{student.mother || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Phone Number</span>
            <strong>{student.phone || "—"}</strong>
          </div>

          <div className="info-item">
            <span>ID Number</span>
            <strong>{student.idNumber || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Class</span>
            <strong>{student.studentClass || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Class Teacher</span>
            <strong>{classTeacherDisplay}</strong>
          </div>

          <div className="info-item full-width">
            <span>Address</span>
            <strong>{student.address || "—"}</strong>
          </div>
        </div>
      </div>

      {/* Edit Student Details Modal */}
      {isEditOpen && (
        <div
          className="student-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-student-modal-title"
        >
          <div className="student-modal">
            <div className="student-modal-header">
              <div>
                <h2 id="edit-student-modal-title">Edit Personal Information</h2>
                <p>
                  Only basic personal details can be updated. Student ID, Class, and Class Teacher are read-only.
                </p>
              </div>
              <button
                type="button"
                className="student-modal-close"
                onClick={handleCancelEdit}
                disabled={savingProfile}
                aria-label="Close edit form"
              >
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="password-alert password-alert-error" role="alert">
                {editError}
              </div>
            )}

            <form className="student-edit-form" onSubmit={handleProfileSave}>
              <div className="student-edit-grid">
                <div className="password-field">
                  <label htmlFor="edit-first-name">First Name</label>
                  <input
                    id="edit-first-name"
                    type="text"
                    value={editForm.firstName}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, firstName: e.target.value }))
                    }
                    maxLength={100}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="password-field">
                  <label htmlFor="edit-last-name">Last Name</label>
                  <input
                    id="edit-last-name"
                    type="text"
                    value={editForm.lastName}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, lastName: e.target.value }))
                    }
                    maxLength={100}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="password-field">
                  <label htmlFor="edit-phone">Phone Number</label>
                  <input
                    id="edit-phone"
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    maxLength={30}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="password-field">
                  <label htmlFor="edit-dob">Date of Birth</label>
                  <input
                    id="edit-dob"
                    type="date"
                    value={editForm.dob}
                    max={todayIso}
                    min="1950-01-01"
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, dob: e.target.value }))
                    }
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="password-field">
                  <label htmlFor="edit-father">Father&apos;s Name</label>
                  <input
                    id="edit-father"
                    type="text"
                    value={editForm.father}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, father: e.target.value }))
                    }
                    maxLength={150}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="password-field">
                  <label htmlFor="edit-mother">Mother&apos;s Name</label>
                  <input
                    id="edit-mother"
                    type="text"
                    value={editForm.mother}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, mother: e.target.value }))
                    }
                    maxLength={150}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="password-field full-width-field">
                  <label htmlFor="edit-gender">Gender</label>
                  <select
                    id="edit-gender"
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, gender: e.target.value }))
                    }
                    disabled={savingProfile}
                    required
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="password-field full-width-field">
                  <label htmlFor="edit-address">Address</label>
                  <textarea
                    id="edit-address"
                    rows={3}
                    value={editForm.address}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    maxLength={1000}
                    disabled={savingProfile}
                    required
                  />
                </div>
              </div>

              <div className="student-modal-actions">
                <button
                  type="button"
                  className="student-btn-secondary"
                  onClick={handleCancelEdit}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="password-submit-btn"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Management */}
      <div className="student-info-section password-management-section">
        <div className="password-section-header">
          <Lock size={20} />
          <div>
            <h2>Password Management</h2>
            <p>Verify your current password to set a new portal password.</p>
          </div>
        </div>

        {passwordError && (
          <div className="password-alert password-alert-error" role="alert">
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div className="password-alert password-alert-success" role="status">
            {passwordSuccess}
          </div>
        )}

        <form className="password-form" onSubmit={handlePasswordSubmit}>
          <div className="password-field">
            <label htmlFor="current-password">Current Password</label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
              required
            />
          </div>

          <div className="password-field">
            <label htmlFor="new-password">New Password</label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              autoComplete="new-password"
              required
            />
          </div>

          <div className="password-field">
            <label htmlFor="confirm-password">Re-enter New Password</label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              required
            />
          </div>

          <div className="password-actions">
            <button
              type="submit"
              className="password-submit-btn"
              disabled={passwordLoading}
            >
              {passwordLoading ? "Changing Password..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>

      {/* Fee Concerns */}
      <StudentFeeConcernsSection
        studentProfile={
          student.id != null
            ? {
                id: student.id,
                firstName: student.firstName,
                lastName: student.lastName,
                idNumber: student.idNumber,
                studentClass: student.studentClass,
              }
            : null
        }
      />
    </div>
  );
}
