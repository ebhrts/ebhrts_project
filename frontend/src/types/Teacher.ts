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

export interface ClassStudent {
  id: number;
  idCardNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  studentClass: string;
  gender: string;
  dateOfBirth: string | null;
  phoneNumber: string;
  fatherName: string;
  motherName: string;
  address: string;
}

export interface TeacherSelfUpdatePayload {
  email: string;
  phone: string;
  qualification: string;
  newPassword?: string;
}

export interface ClassStudentsResponse {
  classTeacherFor: string;
  students: ClassStudent[];
}