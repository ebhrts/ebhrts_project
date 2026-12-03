import type { Student } from "../types/student";

const STUDENTS_API_URL = "http://localhost:8080/api/students";

const studentService = {
  async getStudentById(id: string): Promise<Student | null> {
    const res = await fetch(`${STUDENTS_API_URL}/${id}`);
    if (!res.ok) throw new Error(`Failed to fetch student: ${res.statusText}`);
    return await res.json();
  },

  async updateStudent(
    id: string,
    updates: Partial<Student>
  ): Promise<Student> {
    const res = await fetch(`${STUDENTS_API_URL}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error(`Failed to update student: ${res.statusText}`);
    return await res.json();
  },
};

export default studentService;
