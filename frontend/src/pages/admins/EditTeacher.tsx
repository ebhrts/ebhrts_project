
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

import type { Teacher, TeacherFormData } from "../../types/Teacher";
import { subjectCategories, schoolClasses } from "../../types/teacherData";
import { updateTeacher } from "../../services/teacher";
import "./admins.css";

interface EditTeacherProps {
  teachers: Teacher[];
  onUpdateTeacher: (id: number, data: TeacherFormData) => void;
}

function EditTeacher({ teachers, onUpdateTeacher }: EditTeacherProps) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const teacher = teachers.find((item) => item.id === Number(id));

  const initialForm: TeacherFormData = teacher
    ? {
        employeeCode: teacher.employeeCode,
        fullName: teacher.fullName,
        email: teacher.email,
        phone: teacher.phone,
        qualification: teacher.qualification,
        subjects: [...(teacher.subjects || [])],
        classTeacherFor: teacher.classTeacherFor ?? "",
        password: "",
      }
    : {
        employeeCode: "",
        fullName: "",
        email: "",
        phone: "",
        qualification: "",
        subjects: [],
        classTeacherFor: "",
        password: "",
      };

  const [form, setForm] = useState<TeacherFormData>(initialForm);

  const [error, setError] = useState("");

  if (!teacher) {
    return (
      <div className="edit-teacher-page">
        <h2>Teacher not found</h2>
        <button onClick={() => navigate("/admin/teachers")}>
          Back to Teachers
        </button>
      </div>
    );
  }

  const availableSubjects = Object.values(subjectCategories).flat();

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubjectChange = (subject: string) => {
    setForm((previous) => ({
      ...previous,
      subjects: previous.subjects.includes(subject)
        ? previous.subjects.filter((item) => item !== subject)
        : [...previous.subjects, subject],
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (form.subjects.length === 0) {
      setError("Please select at least one subject.");
      return;
    }

    if (form.classTeacherFor) {
      const assigned = teachers.find(
        (t) => t.id !== teacher.id && t.classTeacherFor === form.classTeacherFor
      );
      if (assigned) {
        setError(`Class ${form.classTeacherFor} is already assigned to ${assigned.fullName}.`);
        return;
      }
    }

    try {
      await updateTeacher(teacher.id, form as unknown as Record<string, unknown>);
      onUpdateTeacher(teacher.id, form);
      navigate(`/admin/teachers/${teacher.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update teacher");
    }
  };

  return (
    <div className="edit-teacher-page">
      <div className="edit-teacher-header">
        <button
          type="button"
          className="edit-back-btn"
          onClick={() => navigate(`/admin/teachers/${teacher.id}`)}
        >
          <ArrowLeft size={18} />
          Back to Profile
        </button>

        <h1>Edit Teacher</h1>
        <p>Update the teacher's information.</p>
      </div>

      <form className="edit-teacher-form" onSubmit={handleSubmit}>
        <h2>Teacher Information</h2>

        <div className="edit-teacher-grid">
          <div className="form-group">
            <label htmlFor="employeeCode">Employee Code *</label>
            <input
              id="employeeCode"
              name="employeeCode"
              value={form.employeeCode}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="fullName">Full Name *</label>
            <input
              id="fullName"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address *</label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone">Phone Number *</label>
            <input
              id="phone"
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="qualification">Qualification *</label>
            <input
              id="qualification"
              name="qualification"
              value={form.qualification}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password *</label>
            <input
              id="password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Subjects *</label>
          <div className="edit-subject-grid">
            {availableSubjects.map((subject) => (
              <label className="edit-subject-checkbox" key={subject}>
                <input
                  type="checkbox"
                  checked={form.subjects.includes(subject)}
                  onChange={() => handleSubjectChange(subject)}
                />
                {subject}
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="classTeacherFor">Class Teacher For</label>
          <select
            id="classTeacherFor"
            name="classTeacherFor"
            value={form.classTeacherFor}
            onChange={handleChange}
          >
            <option value="">Not assigned</option>
            {schoolClasses.map((className) => (
              <option key={className} value={className}>
                {className}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="edit-form-error">{error}</p>}

        <div className="edit-teacher-actions">
          <button
            type="button"
            className="edit-cancel-btn"
            onClick={() => navigate(`/admin/teachers/${teacher.id}`)}
          >
            Cancel
          </button>

          <button type="submit" className="edit-save-btn">
            <Save size={18} />
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditTeacher;
