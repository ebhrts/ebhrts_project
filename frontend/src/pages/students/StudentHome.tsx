import { useEffect, useState } from "react";
import type { StudentHomeData } from "../../types/student";
import { getAuthHeaders } from "../../services/authService";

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
};

export default function StudentHome() {
  const [student, setStudent] = useState<StudentHomeData>(emptyStudent);

  useEffect(() => {
    fetch("http://localhost:8080/api/students/me", {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setStudent(data);
      })
      .catch(() => {
        // Backend not connected yet
      });
  }, []);

  const fullName = `${student.firstName} ${student.lastName}`.trim();

  return (
    <div className="student-page">
      <h1>Student Dashboard</h1>
      <p className="student-welcome">Welcome back!</p>

      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-avatar">
          {student.firstName ? student.firstName.charAt(0).toUpperCase() : "S"}
        </div>

        <div className="profile-details">
          <h2>{fullName || "Student"}</h2>
          <p>Student Profile</p>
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

          <div className="info-item full-width">
            <span>Address</span>
            <strong>{student.address || "—"}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
