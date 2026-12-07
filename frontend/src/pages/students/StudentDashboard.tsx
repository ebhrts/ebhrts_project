import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarCheck,
  Award,
  Wallet,
  Megaphone,
  NotebookPen,
  LogOut,
} from "lucide-react";
import EnquiryBanner from "../../components/common/EnquiryBanner";
import "./students.css";

interface StudentDashboardProps {
  unreadNoticeCount?: number;
}

export default function StudentDashboard({
  unreadNoticeCount = 0,
}: StudentDashboardProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    navigate("/");
  };

  return (
    <div className="student-layout">
      <aside className="student-sidebar">
        <h2>Student Portal</h2>

        <nav className="student-nav">
          <NavLink to="/student" end>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/student/timetable">
            <CalendarDays size={18} />
            <span>Timetable</span>
          </NavLink>
          <NavLink to="/student/attendance">
            <CalendarCheck size={18} />
            <span>Attendance</span>
          </NavLink>
          <NavLink to="/student/results">
            <Award size={18} />
            <span>Exam Results</span>
          </NavLink>
          <NavLink to="/student/fees">
            <Wallet size={18} />
            <span>Fees Details</span>
          </NavLink>
          <NavLink to="/student/diary">
            <NotebookPen size={18} />
            <span>Personal Diary</span>
          </NavLink>
          <NavLink to="/student/notices">
            <Megaphone size={18} />
            <span>Notice Board</span>
            {unreadNoticeCount > 0 && (
              <span
                className="student-notice-badge"
                aria-label={`${unreadNoticeCount} unread notices`}
              >
                {unreadNoticeCount > 99 ? "99+" : unreadNoticeCount}
              </span>
            )}
          </NavLink>
        </nav>

        <button
          type="button"
          className="student-logout"
          onClick={handleLogout}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      <div className="main-section">
        <main className="student-main">
          <Outlet />
        </main>
        <EnquiryBanner />
      </div>
    </div>
  );
}
