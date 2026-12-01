
import { Link, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarCheck,
  Wallet,
  ClipboardList,
  Megaphone,
  UserRound,
  LogOut,
} from "lucide-react";

import "./TeacherDashboard.css";

export default function TeacherDashboard() {
  return (
    <div className="teacher-layout">
      <aside className="teacher-sidebar">
        <h2>Teacher Portal</h2>

        <nav className="teacher-nav">
          <Link to="/teacher">
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </Link>

          <Link to="/teacher/schedule">
            <CalendarDays size={18} />
            <span>My Schedule</span>
          </Link>

          <Link to="/teacher/attendance">
            <CalendarCheck size={18} />
            <span>Attendance Management</span>
          </Link>

          <Link to="/teacher/fees">
            <Wallet size={18} />
            <span>Fee Management</span>
          </Link>

          <Link to="/teacher/exams">
            <ClipboardList size={18} />
            <span>Exam / Assignment Management</span>
          </Link>

          <Link to="/teacher/notices">
            <Megaphone size={18} />
            <span>Notices</span>
          </Link>
        </nav>

        <button
          className="teacher-logout"
          onClick={() => alert("Logout will be connected to authentication later.")}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="teacher-main">
        <Outlet />
      </main>
    </div>
  );
}
