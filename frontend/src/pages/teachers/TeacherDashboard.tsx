import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  Wallet,
  Megaphone,
  LogOut,
} from "lucide-react";

import { getCurrentTeacher } from "../../services/teacher";
import EnquiryBanner from "../../components/common/EnquiryBanner";
import "./teachers.css";

export interface TeacherOutletContext {
  isClassTeacher: boolean;
  teacherChecked: boolean;
}

interface TeacherDashboardProps {
  unreadNoticeCount?: number;
}

export default function TeacherDashboard({
  unreadNoticeCount = 0,
}: TeacherDashboardProps) {
  const navigate = useNavigate();
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [teacherChecked, setTeacherChecked] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentTeacher()
      .then((teacher) => {
        if (active) {
          setIsClassTeacher(Boolean(teacher.classTeacherFor?.trim()));
        }
      })
      .catch(() => {
        if (active) {
          setIsClassTeacher(false);
        }
      })
      .finally(() => {
        if (active) {
          setTeacherChecked(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    navigate("/");
  };

  return (
    <div className="teacher-layout">
      <aside className="teacher-sidebar">
        <h2>Teacher Portal</h2>

        <nav className="teacher-nav">
          <NavLink to="/teacher" end>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          {isClassTeacher && (
            <NavLink to="/teacher/students">
              <Users size={18} />
              <span>My Class</span>
            </NavLink>
          )}

          <NavLink to="/teacher/schedule">
            <CalendarDays size={18} />
            <span>My Schedule</span>
          </NavLink>

          {isClassTeacher && (
            <>
              <NavLink to="/teacher/attendance">
                <CalendarCheck size={18} />
                <span>Attendance</span>
              </NavLink>

              <NavLink to="/teacher/exams">
                <ClipboardList size={18} />
                <span>Exam Management</span>
              </NavLink>

              <NavLink to="/teacher/fees">
                <Wallet size={18} />
                <span>Fee Management</span>
              </NavLink>
            </>
          )}

          <NavLink to="/teacher/notices">
            <Megaphone size={18} />
            <span>Notice Board</span>
            {unreadNoticeCount > 0 && (
              <span
                className="teacher-notice-badge"
                aria-label={`${unreadNoticeCount} unread notices`}
              >
                {unreadNoticeCount > 99 ? "99+" : unreadNoticeCount}
              </span>
            )}
          </NavLink>
        </nav>

        <button
          type="button"
          className="teacher-logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      <div className="main-section">
        <main className="teacher-main">
          <Outlet context={{ isClassTeacher, teacherChecked } satisfies TeacherOutletContext} />
        </main>
        <EnquiryBanner />
      </div>
    </div>
  );
}
