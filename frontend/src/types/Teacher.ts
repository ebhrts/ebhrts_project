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

export type RepresentativeRole =
  | "CLASS_MONITOR"
  | "ENVIRONMENTAL_CLEANING_MANAGER"
  | "SOCIAL_ACTIVITIES_MANAGER";

export interface ClassRepresentative {
  roleType: RepresentativeRole;
  roleLabel: string;
  studentId: number | null;
  studentName: string;
  idCardNumber: string;
}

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
  attendancePercentage: number | null;
  attendancePresentDays: number;
  attendanceTotalDays: number;
  examPercentage: number | null;
  examCount: number;
  representativeRole: RepresentativeRole | null;
  representativeRoleLabel: string | null;
}

export interface UpdateClassStudentPayload {
  firstName: string;
  lastName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  gender: string;
  phoneNumber: string;
  address: string;
}

export interface AssignRepresentativePayload {
  roleType: RepresentativeRole;
  studentId: number | null;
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
  representatives: ClassRepresentative[];
}
