export interface Teacher {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  subjects: string[];
  classTeacherFor: string;
  userId?: number | null;
  password?: string;
}

export type TeacherFormData = Omit<Teacher, "id">;