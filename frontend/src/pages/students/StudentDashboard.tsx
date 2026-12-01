
import { Link, Outlet } from "react-router-dom";
import "./StudentDashboard.css";

export default function StudentDashboard() {
  return (
    <div className="student-layout">

      <aside className="student-sidebar">
        <h2>Student Portal</h2>

        <nav className="student-nav">
          <Link to="/student">Dashboard</Link>
          <Link to="/student/notices">Notice Board</Link>
          <Link to="/student/timetable">Timetable</Link>
          <Link to="/student/attendance">Attendance</Link>
          <Link to="/student/fees">Fees Details</Link>
          <Link to="/student/results">Exam Result</Link>
        </nav>

        <button
          className="student-logout"
          onClick={() => alert("Logged out!")}
        >
          Logout
        </button>
      </aside>

      <main className="student-main">
        <Outlet />
      </main>

    </div>
  );
}
