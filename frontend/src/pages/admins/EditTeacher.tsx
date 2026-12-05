
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

import type { Teacher, TeacherFormData } from "../../types/Teacher";
import { subjectCategories, schoolClasses } from "../../types/teacherData";
import { getTeacherById, updateTeacher } from "../../services/teacher";
import "./admins.css";

interface EditTeacherProps {
  teachers: Teacher[];
  onUpdateTeacher: (teacher: Teacher) => void;
}

function toTeacherFormData(teacher: Teacher): TeacherFormData {
  return {
    employeeCode: teacher.employeeCode,
    fullName: teacher.fullName,
    email: teacher.email,
    phone: teacher.phone,
    qualification: teacher.qualification,
    subjects: Array.isArray(teacher.subjects) ? [...teacher.subjects] : [],
    classTeacherFor: teacher.classTeacherFor || "",
    password: "",
  };
}

const emptyForm: TeacherFormData = {
  employeeCode: "",
  fullName: "",
  email: "",
  phone: "",
  qualification: "",
  subjects: [],
  classTeacherFor: "",
  password: "",
};

function EditTeacher({ teachers, onUpdateTeacher }: EditTeacherProps) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const teacherFromProps = teachers.find((item) => item.id === Number(id));
  const [fetchedTeacher, setFetchedTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(!teacherFromProps);

  const teacher = teacherFromProps ?? fetchedTeacher;

  const [form, setForm] = useState<TeacherFormData>(() =>
    teacherFromProps ? toTeacherFormData(teacherFromProps) : emptyForm
  );

  const [error, setError] = useState("");

  useEffect(() => {
    if (teacherFromProps || !id) return;
    let cancelled = false;
    getTeacherById(id)
      .then((data) => {
        if (!cancelled && data) {
          setFetchedTeacher(data);
          setForm(toTeacherFormData(data));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, teacherFromProps]);

  if (loading && !teacher) {
    return (
      <div className="edit-teacher-page">
        <p>Loading teacher details...</p>
      </div>
    );
  }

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

    try {
      const savedTeacher = await updateTeacher(
        teacher.id,
        form as unknown as Record<string, unknown>
      );
      onUpdateTeacher(savedTeacher);
      navigate(`/admin/teachers/${teacher.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update teacher.");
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
            <label htmlFor="password">New Password (optional)</label>
            <input
              id="password"
              type="password"
              name="password"
              value={form.password ?? ""}
              onChange={handleChange}
              placeholder="Leave blank to keep existing"
              minLength={8}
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
