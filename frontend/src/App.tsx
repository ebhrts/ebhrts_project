
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import StudentDashboard from "./pages/students/StudentDashboard";
import StudentHome from "./pages/students/StudentHome";
import StudentNotices from "./pages/students/StudentNotices";
import StudentTimetable from "./pages/students/StudentTimeTable";
import StudentAttendance from "./pages/students/StudentAttendance";
import StudentFees from "./pages/students/StudentFees";
import StudentResults from "./pages/students/StudentResults";

import TeacherDashboard from "./pages/teachers/TeacherDashboard";
import TeacherHome from "./pages/teachers/teacher/TeacherHome";
import MySchedule from "./pages/teachers/teacher/MySchedule";
import Notices from "./pages/teachers/teacher/Notices";
import AttendanceManagement from "./pages/teachers/teacher/AttendanceManagement";
import FeeManagement from "./pages/teachers/teacher/FeeManagement";
import ExamAssignmentManagement from "./pages/teachers/teacher/ExamAssignmentManagement";

import TeacherManagement from "./pages/teachers/TeacherManagement";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/student" replace />} />

        {/* Student Routes */}
        <Route path="/student" element={<StudentDashboard />}>
          <Route index element={<StudentHome />} />
          <Route path="notices" element={<StudentNotices />} />
          <Route path="timetable" element={<StudentTimetable />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="results" element={<StudentResults />} />
        </Route>

        {/* Admin Teacher Management Route */}
        <Route
          path="/admin/teachers/*"
          element={<TeacherManagement />}
        />

        {/* Teacher Routes */}
        <Route path="/teacher" element={<TeacherDashboard />}>
          <Route index element={<TeacherHome />} />
          <Route path="schedule" element={<MySchedule />} />
          <Route path="attendance" element={<AttendanceManagement />} />
          <Route path="fees" element={<FeeManagement />} />
          <Route path="exams" element={<ExamAssignmentManagement />} />
          <Route path="notices" element={<Notices />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
