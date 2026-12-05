export interface Teacher {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: number;
  qualification: string;
  subjects: string[];
  classTeacherFor: string;
}

export type TeacherFormData = Omit<Teacher, "id">;