
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  BookOpen,
  BriefcaseBusiness,
} from "lucide-react";

import type { Teacher } from "../../../types/Teacher";
import "./TeacherProfile.css";

interface TeacherProfileProps {
  teacher: Teacher;
}

function TeacherProfile({ teacher }: TeacherProfileProps) {
  const navigate = useNavigate();

  return (
    <div className="teacher-profile-page">
      <button
        className="profile-back-btn"
        onClick={() => navigate("/admin/teachers")}
      >
        <ArrowLeft size={18} />
        Back to Teacher Directory
      </button>

      <div className="profile-main-card">
        <div className="profile-banner">
          <div className="profile-avatar">
            {teacher.fullName.charAt(0).toUpperCase()}
          </div>

          <div className="profile-heading">
            <h1>{teacher.fullName}</h1>
            <p>{teacher.employeeCode}</p>
            <span>Teacher</span>
          </div>
        </div>

        <div className="profile-details">
          <h2>Personal Information</h2>

          <div className="profile-details-grid">
            <div className="profile-detail-item">
              <UserRound size={19} />
              <div>
                <span>Full Name</span>
                <strong>{teacher.fullName}</strong>
              </div>
            </div>

            <div className="profile-detail-item">
              <BriefcaseBusiness size={19} />
              <div>
                <span>Employee Code</span>
                <strong>{teacher.employeeCode}</strong>
              </div>
            </div>

            <div className="profile-detail-item">
              <Mail size={19} />
              <div>
                <span>Email Address</span>
                <strong>{teacher.email}</strong>
              </div>
            </div>

            <div className="profile-detail-item">
              <Phone size={19} />
              <div>
                <span>Phone Number</span>
                <strong>{teacher.phone}</strong>
              </div>
            </div>

            <div className="profile-detail-item">
              <GraduationCap size={19} />
              <div>
                <span>Qualification</span>
                <strong>{teacher.qualification}</strong>
              </div>
            </div>

            <div className="profile-detail-item">
              <BookOpen size={19} />
              <div>
                <span>Class Teacher For</span>
                <strong>{teacher.classTeacherFor || "Not assigned"}</strong>
              </div>
            </div>
          </div>

          <div className="profile-subject-section">
            <h2>Subjects Handled</h2>

            <div className="profile-subject-tags">
              {teacher.subjects.length > 0 ? (
                teacher.subjects.map((subject) => (
                  <span key={subject}>{subject}</span>
                ))
              ) : (
                <p>No subjects assigned.</p>
              )}
            </div>
          </div>

          <div className="profile-actions">
            <button
              className="profile-edit-btn"
              onClick={() =>
                navigate(`/admin/teachers/${teacher.id}/edit`)
              }
            >
              Edit Teacher Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TeacherProfile;
