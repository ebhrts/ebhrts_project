import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './pages/public/LandingPage';
import Login from './pages/auth/Login';

import StudentHome from './pages/students/StudentHome';
import StudentNotices from './pages/students/StudentNotices';
import StudentTimetable from './pages/students/StudentTimeTable';
import StudentAttendance from './pages/attendance/StudentAttendance';
import StudentFees from './pages/students/StudentFees';
import StudentResults from './pages/students/StudentResults';

import TeacherHome from './pages/teachers/teacher/TeacherHome';
import MySchedule from './pages/teachers/teacher/MySchedule';
import Notices from './pages/teachers/teacher/Notices';
import AttendanceManagement from './pages/teachers/teacher/AttendanceManagement';
import FeeManagement from './pages/teachers/teacher/FeeManagement';
import ExamAssignmentManagement from './pages/teachers/teacher/ExamAssignmentManagement';

const StudentDashboard = lazy(() => import('./pages/students/StudentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/teachers/TeacherDashboard'));

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
        <Routes>
          {/* 1. Public School Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* 2. Authentication: Login Page */}
          <Route path="/login" element={<Login />} />

          {/* 3. Student Routes */}
          <Route path="/student" element={<StudentDashboard />}>
            <Route index element={<StudentHome />} />
            <Route path="notices" element={<StudentNotices />} />
            <Route path="timetable" element={<StudentTimetable />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="fees" element={<StudentFees />} />
            <Route path="results" element={<StudentResults />} />
          </Route>

          {/* 4. Teacher Routes */}
          <Route path="/teacher" element={<TeacherDashboard />}>
            <Route index element={<TeacherHome />} />
            <Route path="schedule" element={<MySchedule />} />
            <Route path="attendance" element={<AttendanceManagement />} />
            <Route path="fees" element={<FeeManagement />} />
            <Route path="exams" element={<ExamAssignmentManagement />} />
            <Route path="notices" element={<Notices />} />
          </Route>

          {/* 5. Admin Route */}
          <Route
            path="/admin"
            element={<div className="p-8 text-2xl font-bold">Admin Dashboard</div>}
          />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
