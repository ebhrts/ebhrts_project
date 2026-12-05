
import { useEffect, useState } from "react";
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
} from "lucide-react";

import type { Teacher } from "../../types/Teacher";
import { getCurrentTeacher } from "../../services/teacher";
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getCurrentTeacher()
      .then((data) => {
        if (!cancelled) {
          setTeacher(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setTeacher(emptyTeacher);
          setError(getLoadErrorMessage(err));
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
    getCurrentTeacher()
      .then((data) => {
        setTeacher(data);
      })
      .catch((err) => {
        setTeacher(emptyTeacher);
        setError(getLoadErrorMessage(err));
      })
      .finally(() => {
        setLoading(false);
      });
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
        <div className="teacher-profile-heading">
          <div className="teacher-home-avatar">
            <UserRound size={30} />
          </div>

          <div>
            <h2>{teacher.fullName || (loading ? "Loading..." : "Teacher")}</h2>
            <p>Teacher Profile</p>
          </div>
        </div>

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
      </section>

      <footer className="teacher-home-footer">
        SchoolHub Teacher Portal
      </footer>
    </div>
  );
}
