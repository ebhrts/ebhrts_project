import React, { Suspense, lazy, useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useOutletContext, useParams, useLocation } from 'react-router-dom';

import LandingPage from './pages/public/LandingPage';
import Login from './pages/auth/Login';

import StudentHome from './pages/students/StudentHome';
import StudentDiary from './pages/students/StudentDiary';
import AdminTimetable from './pages/timetable/AdminTimetable';
import StudentTimetable from './pages/timetable/StudentTimetable';
import StudentAttendance from './pages/attendance/StudentAttendance';
import StudentAttendanceEdit from './pages/attendance/StudentAttendanceEdit';
import StudentFees from './pages/fees/Studentfees';
import TeacherFees from './pages/fees/Teacherfees';
import StudentExamsResults from './pages/exams/StudentExamsResults';
import StudentExamEdit from './pages/exams/StudentExamEdit';
import { NoticeBoard } from './pages/notices/NoticeBoard';
import { CreateNotice } from './pages/notices/CreateNotice';
import {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice,
} from './services/noticeApi';
import { getTeachers } from './services/teacher';
import type { Notice } from './types/notice';
import type { Teacher } from './types/Teacher';
import {
  countUnreadNotices,
  saveSeenNoticeIds,
  type NoticeViewerRole,
} from './utils/noticeBadge';

import TeacherHome from './pages/teachers/TeacherHome';
import TeacherClassStudents from './pages/teachers/TeacherClassStudents';
import TeacherTimetable from './pages/timetable/TeacherTimetable';

const StudentDashboard = lazy(() => import('./pages/students/StudentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/teachers/TeacherDashboard'));
import type { TeacherOutletContext } from './pages/teachers/TeacherDashboard';

const ClassTeacherOnlyRoute: React.FC = () => {
  const { isClassTeacher, teacherChecked } = useOutletContext<TeacherOutletContext>();
  if (!teacherChecked) {
    return null;
  }
  if (!isClassTeacher) {
    return <Navigate to="/teacher" replace />;
  }
  return <Outlet />;
};

import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import { Dashboard as AdminDashboard } from './pages/admins/Dashboard';
import { AdmissionForm } from './pages/admins/AdmissionForm';
import { AdminDetails } from './pages/admins/AdminDetails';
import AddTeacher from './pages/admins/AddTeacher';
import EditTeacher from './pages/admins/EditTeacher';
import TeacherDirectory from './pages/admins/TeacherDirectory';
import TeacherProfile from './pages/admins/TeacherProfile';
import StudentDirectory from './pages/admins/StudentDirectory';
import StudentProfile from './pages/students/StudentProfile';

const TeacherProfileRoute: React.FC<{ teachers: Teacher[] }> = ({ teachers }) => {
  const { id } = useParams<{ id: string }>();
  const teacher = teachers.find((t) => t.id === Number(id));
  return <TeacherProfile teacher={teacher} />;
};

const NoticeSyncOnAuth: React.FC<{ onRefresh: () => void }> = ({ onRefresh }) => {
  const location = useLocation();

  useEffect(() => {
    if (localStorage.getItem('token')) {
      onRefresh();
    }
  }, [location.pathname, onRefresh]);

  return null;
};

export const App: React.FC = () => {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [noticeReadVersion, setNoticeReadVersion] = useState(0);

  const refreshNotices = useCallback(() => {
    if (!localStorage.getItem('token')) return;
    getNotices()
      .then((data) => {
        setNotices(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error('Failed to load notices from backend:', err.message);
      });
  }, []);

  const refreshTeachers = useCallback(() => {
    const role = localStorage.getItem('userRole');
    if (!localStorage.getItem('token') || role === 'STUDENT') return;
    getTeachers()
      .then((data) => {
        if (Array.isArray(data)) setTeachers(data);
      })
      .catch((err) => {
        console.error('Failed to load teachers from backend:', err.message);
      });
  }, []);

  const refreshOnAuth = useCallback(() => {
    refreshNotices();
    refreshTeachers();
  }, [refreshNotices, refreshTeachers]);

  const handleAddTeacher = (savedTeacher: Teacher) => {
    setTeachers((prev) => [...prev, savedTeacher]);
  };

  const handleUpdateTeacher = (savedTeacher: Teacher) => {
    setTeachers((prev) => {
      const exists = prev.some((t) => t.id === savedTeacher.id);
      return exists
        ? prev.map((t) => (t.id === savedTeacher.id ? savedTeacher : t))
        : [...prev, savedTeacher];
    });
  };

  const handleDeleteTeacher = (id: number) => {
    setTeachers((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddNotice = async (newNotice: Notice) => {
    const noticePayload: Omit<Notice, 'id'> = {
      title: newNotice.title,
      content: newNotice.content,
      category: newNotice.category,
      venue: newNotice.venue,
      targetAudience: newNotice.targetAudience ?? 'BOTH',
      publishedDate: newNotice.publishedDate,
      expiryDate: newNotice.expiryDate,
      attachments: newNotice.attachments,
    };
    const savedNotice = await createNotice(noticePayload);
    setNotices((prev) => [savedNotice, ...prev]);
  };

  const handleUpdateNotice = async (updatedNotice: Notice) => {
    const { id, ...noticePayload } = updatedNotice;
    const savedNotice = await updateNotice(String(id), noticePayload);
    setNotices((prev) =>
      prev.map((n) => (n.id === savedNotice.id ? savedNotice : n))
    );
  };

  const handleDeleteNotice = async (id: number) => {
    await deleteNotice(String(id));
    setNotices((prev) => prev.filter((n) => n.id !== id));
  };

  const handleMarkNoticesSeen = useCallback(
    (role: NoticeViewerRole) => {
      if (notices.length === 0) return;
      if (countUnreadNotices(notices, role) === 0) return;
      saveSeenNoticeIds(
        role,
        notices.map((n) => n.id)
      );
      setNoticeReadVersion((prev) => prev + 1);
    },
    [notices]
  );

  const handleMarkStudentNoticesSeen = useCallback(
    () => handleMarkNoticesSeen('STUDENT'),
    [handleMarkNoticesSeen]
  );

  const handleMarkTeacherNoticesSeen = useCallback(
    () => handleMarkNoticesSeen('TEACHER'),
    [handleMarkNoticesSeen]
  );

  // Recompute unread counts whenever notices or seen state changes
  void noticeReadVersion;
  const studentUnreadCount = countUnreadNotices(notices, 'STUDENT');
  const teacherUnreadCount = countUnreadNotices(notices, 'TEACHER');

  return (
    <BrowserRouter>
      <NoticeSyncOnAuth onRefresh={refreshOnAuth} />
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
        <Routes>
          {/* 1. Public School Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* 2. Authentication: Login Page */}
          <Route path="/login" element={<Login />} />

          {/* 3. Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
            <Route
              path="/student"
              element={<StudentDashboard unreadNoticeCount={studentUnreadCount} />}
            >
              <Route index element={<StudentHome />} />
              <Route
                path="notices"
                element={
                  <NoticeBoard
                    notices={notices}
                    onMarkSeen={handleMarkStudentNoticesSeen}
                  />
                }
              />
              <Route path="timetable" element={<StudentTimetable />} />
              <Route path="attendance" element={<StudentAttendance />} />
              <Route path="fees" element={<StudentFees />} />
              <Route path="diary" element={<StudentDiary />} />
              <Route path="results" element={<StudentExamsResults />} />
            </Route>
          </Route>

          {/* 4. Teacher Routes */}
          <Route element={<ProtectedRoute allowedRoles={['TEACHER']} />}>
            <Route
              path="/teacher"
              element={<TeacherDashboard unreadNoticeCount={teacherUnreadCount} />}
            >
              <Route index element={<TeacherHome />} />
              <Route path="schedule" element={<TeacherTimetable />} />
              <Route element={<ClassTeacherOnlyRoute />}>
                <Route path="students" element={<TeacherClassStudents />} />
                <Route path="attendance" element={<StudentAttendanceEdit />} />
                <Route path="fees" element={<TeacherFees />} />
                <Route path="exams" element={<StudentExamEdit />} />
              </Route>
              <Route
                path="notices"
                element={
                  <NoticeBoard
                    notices={notices}
                    onMarkSeen={handleMarkTeacherNoticesSeen}
                  />
                }
              />
            </Route>
          </Route>

          {/* 5. Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<MainLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="admission-form" element={<AdmissionForm />} />
              <Route path="details" element={<AdminDetails />} />
              {/* Admin Timetable Management */}
              <Route path="timetable" element={<AdminTimetable />} />
              <Route
                path="notice-board"
                element={
                  <CreateNotice
                    notices={notices}
                    onAddNotice={handleAddNotice}
                    onUpdateNotice={handleUpdateNotice}
                    onDeleteNotice={handleDeleteNotice}
                  />
                }
              />
              <Route path="students" element={<StudentDirectory />} />
              <Route path="students/:id" element={<StudentProfile />} />
              <Route
                path="teachers"
                element={
                  <TeacherDirectory
                    teachers={teachers}
                    onDeleteTeacher={handleDeleteTeacher}
                  />
                }
              />
              <Route
                path="teachers/new"
                element={<AddTeacher onAddTeacher={handleAddTeacher} />}
              />
              <Route
                path="teachers/:id"
                element={<TeacherProfileRoute teachers={teachers} />}
              />
              <Route
                path="teachers/:id/edit"
                element={
                  <EditTeacher
                    teachers={teachers}
                    onUpdateTeacher={(id, data) => handleUpdateTeacher({ id, ...data })}
                  />
                }
              />
            </Route>
            <Route
              path="/notices/create"
              element={<Navigate to="/admin/notice-board" replace />}
            />
          </Route>
          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
