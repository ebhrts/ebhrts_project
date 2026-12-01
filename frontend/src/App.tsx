import React, { Suspense, lazy, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './pages/public/LandingPage';
import Login from './pages/auth/Login';

import StudentHome from './pages/students/StudentHome';
import StudentTimetable from './pages/students/StudentTimeTable';
import StudentAttendance from './pages/attendance/StudentAttendance';
import StudentFees from './pages/students/StudentFees';
import StudentResults from './pages/students/StudentResults';
import { NoticeBoard } from './pages/notices/NoticeBoard';
import { CreateNotice } from './pages/admins/CreateNotice';
import {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice,
} from './services/noticeApi';
import type { Notice } from './types/notice';

import TeacherHome from './pages/teachers/teacher/TeacherHome';
import MySchedule from './pages/teachers/teacher/MySchedule';
import Notices from './pages/teachers/teacher/Notices';
import AttendanceManagement from './pages/teachers/teacher/AttendanceManagement';
import FeeManagement from './pages/teachers/teacher/FeeManagement';
import ExamAssignmentManagement from './pages/teachers/teacher/ExamAssignmentManagement';

const StudentDashboard = lazy(() => import('./pages/students/StudentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/teachers/TeacherDashboard'));

export const App: React.FC = () => {
  const [notices, setNotices] = useState<Notice[]>([]);

  useEffect(() => {
    getNotices()
      .then((data) => {
        setNotices(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error('Failed to load notices from backend:', err.message);
      });
  }, []);

  const handleAddNotice = async (newNotice: Notice) => {
    try {
      const noticePayload: Omit<Notice, 'id'> = {
        title: newNotice.title,
        content: newNotice.content,
        category: newNotice.category,
        venue: newNotice.venue,
        priority: newNotice.priority,
        isPinned: newNotice.isPinned,
        publishedDate: newNotice.publishedDate,
        attachments: newNotice.attachments,
      };
      const savedNotice = await createNotice(noticePayload);
      setNotices((prev) => [savedNotice, ...prev]);
    } catch (err) {
      console.warn('Failed to save to backend, saving in local state:', err);
      setNotices((prev) => [newNotice, ...prev]);
    }
  };

  const handleUpdateNotice = async (updatedNotice: Notice) => {
    try {
      const { id, ...noticePayload } = updatedNotice;
      const savedNotice = await updateNotice(String(id), noticePayload);
      setNotices((prev) =>
        prev.map((n) => (n.id === savedNotice.id ? savedNotice : n))
      );
    } catch (err) {
      console.warn('Failed to update on backend, updating in local state:', err);
      setNotices((prev) =>
        prev.map((n) => (n.id === updatedNotice.id ? updatedNotice : n))
      );
    }
  };

  const handleDeleteNotice = async (id: number) => {
    try {
      await deleteNotice(String(id));
      setNotices((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.warn('Failed to delete on backend, deleting in local state:', err);
      setNotices((prev) => prev.filter((n) => n.id !== id));
    }
  };

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import StudentDashboard from "./pages/students/StudentDashboard";
import StudentHome from "./pages/students/StudentHome";
import StudentNotices from "./pages/students/StudentNotices";
import StudentTimetable from "./pages/students/StudentTimeTable";
import StudentAttendance from "./pages/students/StudentAttendance";
import StudentFees from "./pages/fees/Student-fees";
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
            <Route path="notices" element={<NoticeBoard notices={notices} />} />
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
          <Route
            path="/notices/create"
            element={
              <CreateNotice
                notices={notices}
                onAddNotice={handleAddNotice}
                onUpdateNotice={handleUpdateNotice}
                onDeleteNotice={handleDeleteNotice}
              />
            }
          />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
