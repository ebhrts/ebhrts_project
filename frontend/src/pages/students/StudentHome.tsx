import { useEffect, useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { getAuthHeaders } from "../../services/authService";
import type { StudentHomeData } from "../../types/student";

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
};

export default function StudentHome() {
  const [student, setStudent] = useState<StudentHomeData>(emptyStudent);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
          <h2>{loading ? "Loading profile..." : fullName || "Student"}</h2>
          <p>
            {student.studentClass ? `Class: ${student.studentClass}` : "Student Profile"}
          </p>
          <span className="profile-id">
            ID: {student.idNumber || "—"}
          </span>
        </div>
      </div>

      {/* Student Information */}
      <div className="student-info-section">
        <h2>Personal Information</h2>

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
            <span>Father Name</span>
            <strong>{student.father || "—"}</strong>
          </div>

          <div className="info-item">
            <span>Mother Name</span>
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

          <div className="info-item full-width">
            <span>Address</span>
            <strong>{student.address || "—"}</strong>
          </div>
        </div>
      </div>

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
    </div>
  );
}
