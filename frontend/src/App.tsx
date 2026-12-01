
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import StudentDashboard from "./pages/students/StudentDashboard";
import StudentHome from "./pages/students/StudentHome";
import StudentNotices from "./pages/students/StudentNotices";
import StudentTimetable from "./pages/students/StudentTimeTable";
//import StudentAttendance from "./pages/students/StudentAttendance";
import StudentAttendance from "./pages/attendance/StudentAttendance";
import StudentFees from "./pages/students/StudentFees";
import StudentResults from "./pages/students/StudentResults";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/student" replace />} />

        <Route path="/student" element={<StudentDashboard />}>
          <Route index element={<StudentHome />} />
          <Route path="notices" element={<StudentNotices />} />
          <Route path="timetable" element={<StudentTimetable />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="results" element={<StudentResults />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
