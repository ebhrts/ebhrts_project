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
const TeacherManagement = lazy(() => import('./pages/teachers/TeacherManagement'));

import MainLayout from './components/layout/MainLayout';
import { Dashboard as AdminDashboard } from './pages/dashboard/Dashboard';
import { AdmissionForm } from './pages/admins/AdmissionForm';
import { AdmissionManagement } from './pages/admins/AdmissionManagement';
import { AdminDetails } from './pages/admins/AdminDetails';
import { FeesManagement } from './pages/fees/FeesManagement';
import { Attendance } from './pages/attendance/Attendance';
import { TimeTable } from './pages/timetable/TimeTable';
import { ExamResult } from './pages/exams/ExamResult';
import StudentProfile from './pages/students/StudentProfile';
import StudentDirectory from './pages/students/StudentDirectory';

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

          {/* 5. Admin Routes */}
          <Route path="/admin" element={<MainLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="admission-form" element={<AdmissionForm />} />
            <Route path="admissions" element={<AdmissionManagement />} />
            <Route path="details" element={<AdminDetails />} />
            <Route path="teachers/*" element={<TeacherManagement />} />
            <Route path="fees" element={<FeesManagement />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="timetable" element={<TimeTable />} />
            <Route path="exam-result" element={<ExamResult />} />
            <Route path="notice-board" element={<NoticeBoard notices={notices} />} />
            <Route path="students" element={<StudentDirectory />} />
            <Route path="students/:id" element={<StudentProfile />} />
          </Route>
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
