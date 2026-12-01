
import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import type { Teacher, TeacherFormData } from "../../types/Teacher";
import { initialTeachers } from "./teacherData";

import TeacherDirectory from "./admin/TeacherDirectory";
import AddTeacher from "./admin/AddTeacher";
import TeacherProfile from "./admin/TeacherProfile";
import EditTeacher from "./admin/EditTeacher";

function TeacherManagement() {
  const [teachers, setTeachers] = useState<Teacher[]>(initialTeachers);

  const handleAddTeacher = (teacherData: TeacherFormData) => {
    const newTeacher: Teacher = {
      id: Math.max(0, ...teachers.map((teacher) => teacher.id)) + 1,
      ...teacherData,
    };

    setTeachers((previous) => [...previous, newTeacher]);
  };

  const handleUpdateTeacher = (
    id: number,
    updatedData: TeacherFormData
  ) => {
    setTeachers((previous) =>
      previous.map((teacher) =>
        teacher.id === id
          ? { ...updatedData, id }
          : teacher
      )
    );
  };

  const handleDeleteTeacher = (id: number) => {
    setTeachers((previous) =>
      previous.filter((teacher) => teacher.id !== id)
    );
  };

  return (
    <Routes>
      <Route
        index
        element={
          <TeacherDirectory
            teachers={teachers}
            onDeleteTeacher={handleDeleteTeacher}
          />
        }
      />

      <Route
        path="new"
        element={
          <AddTeacher onAddTeacher={handleAddTeacher} />
        }
      />

      <Route
        path=":id"
        element={
          <TeacherProfileRoute teachers={teachers} />
        }
      />

      <Route
        path=":id/edit"
        element={
          <EditTeacher
            teachers={teachers}
            onUpdateTeacher={handleUpdateTeacher}
          />
        }
      />

      <Route
        path="*"
        element={<Navigate to="/admin/teachers" replace />}
      />
    </Routes>
  );
}

interface TeacherProfileRouteProps {
  teachers: Teacher[];
}

function TeacherProfileRoute({ teachers }: TeacherProfileRouteProps) {
  const teacherId = Number(
    window.location.pathname.split("/").filter(Boolean).at(-1)
  );

  const teacher = teachers.find((item) => item.id === teacherId);

  if (!teacher) {
    return <Navigate to="/admin/teachers" replace />;
  }

  return <TeacherProfile teacher={teacher} />;
}

export default TeacherManagement;
