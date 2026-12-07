
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus } from "lucide-react";

import type { Teacher, TeacherFormData } from "../../types/Teacher";
import { subjectCategories, schoolClasses } from "../../types/teacherData";
import { createTeacher, getTeachers } from "../../services/teacher";
import "./admins.css";

interface AddTeacherProps {
  onAddTeacher: (teacher: Teacher) => void;
}

function AddTeacher({ onAddTeacher }: AddTeacherProps) {
  const navigate = useNavigate();

  const [form, setForm] = useState<TeacherFormData>({
    employeeCode: "",
    fullName: "",
    email: "",
    phone: "",
    qualification: "",
    subjects: [],
    classTeacherFor: "",
    password: "",
  });

  const [error, setError] = useState("");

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
      if (form.classTeacherFor) {
        const existingTeachers = await getTeachers();
        if (Array.isArray(existingTeachers)) {
          const assigned = existingTeachers.find(
            (t: { classTeacherFor?: string }) =>
              t.classTeacherFor === form.classTeacherFor
          );
          if (assigned) {
            setError(
              `Class ${form.classTeacherFor} is already assigned to ${assigned.fullName}.`
            );
            return;
          }
        }
      }

      const savedTeacher = await createTeacher(form as unknown as Record<string, unknown>);
      onAddTeacher(savedTeacher);
      navigate("/admin/teachers");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add teacher");
    }
  };

  return (
    <div className="add-teacher-page">
      <div className="add-teacher-header">
        <button
          type="button"
          className="back-button"
          onClick={() => navigate("/admin/teachers")}
        >
          <ArrowLeft size={18} />
          Back to Teachers
        </button>

        <h1>Add New Teacher</h1>
        <p>Enter the teacher's personal and professional details.</p>
      </div>

      <form className="add-teacher-form" onSubmit={handleSubmit}>
        <h2>Teacher Information</h2>

        <div className="add-teacher-grid">
          <div className="form-group">
            <label htmlFor="employeeCode">Employee Code *</label>
            <input
              id="employeeCode"
              name="employeeCode"
              value={form.employeeCode}
              onChange={handleChange}
              placeholder="Example: TCH008"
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
              placeholder="Enter full name"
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
              placeholder="Enter email address"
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
              placeholder="Enter phone number"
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
              placeholder="Example: M.Sc Mathematics"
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
              placeholder="Create login password"
              minLength={8}
              required
            />
          </div>
        </div>

        <div className="form-group subject-selection">
          <label>Subjects *</label>
          <p>Select all subjects assigned to this teacher.</p>

          <div className="subject-checkbox-grid">
            {availableSubjects.map((subject) => (
              <label className="subject-checkbox" key={subject}>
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

        {error && <p className="form-error">{error}</p>}

        <div className="add-teacher-actions">
          <button
            type="button"
            className="cancel-teacher-btn"
            onClick={() => navigate("/admin/teachers")}
          >
            Cancel
          </button>

          <button type="submit" className="save-teacher-btn">
            <UserPlus size={18} />
            Add Teacher
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddTeacher;
