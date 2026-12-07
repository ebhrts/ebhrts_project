
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  BookOpen,
  BriefcaseBusiness,
} from "lucide-react";

import type { Teacher } from "../../types/Teacher";
import { getTeacherById } from "../../services/teacher";
import "./admins.css";

interface TeacherProfileProps {
  teacher?: Teacher;
}

function TeacherProfile({ teacher: initialTeacher }: TeacherProfileProps) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [fetchedTeacher, setFetchedTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(!initialTeacher);

  useEffect(() => {
    if (initialTeacher || !id) return;
    let cancelled = false;
    getTeacherById(id)
      .then((data) => {
        if (!cancelled) {
          setFetchedTeacher(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedTeacher(null);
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
  }, [id, initialTeacher]);

  const teacher = initialTeacher ?? fetchedTeacher;

  if (loading && !teacher) {
    return (
      <div className="teacher-profile-page">
        <p>Loading teacher profile...</p>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="teacher-profile-page">
        <button
          className="profile-back-btn"
          onClick={() => navigate("/admin/teachers")}
        >
          <ArrowLeft size={18} />
          Back to Teacher Directory
        </button>
        <div className="profile-main-card" style={{ padding: "24px" }}>
          <h2>Teacher not found</h2>
        </div>
      </div>
    );
  }

  const subjects = Array.isArray(teacher.subjects) ? teacher.subjects : [];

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
            {teacher.fullName ? teacher.fullName.charAt(0).toUpperCase() : "T"}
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
              {subjects.length > 0 ? (
                subjects.map((subject) => (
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
