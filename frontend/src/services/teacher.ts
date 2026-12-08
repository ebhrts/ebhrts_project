import type {
  AssignRepresentativePayload,
  ClassRepresentative,
  ClassStudent,
  ClassStudentsResponse,
  Teacher,
  TeacherSelfUpdatePayload,
  UpdateClassStudentPayload,
} from '../types/Teacher';
import { getAuthHeaders } from './authService';

const TEACHERS_URL = 'http://localhost:8080/api/teachers';
const ADMIN_TEACHERS_URL = 'http://localhost:8080/api/admin/teachers';

function normalizeTeacher(data: Partial<Teacher>): Teacher {
  return {
    id: data.id ?? 0,
    employeeCode: data.employeeCode ?? '',
    fullName: data.fullName ?? '',
    email: data.email ?? '',
    phone: data.phone != null ? String(data.phone) : '',
    qualification: data.qualification ?? '',
    subjects: Array.isArray(data.subjects) ? data.subjects : [],
    classTeacherFor: data.classTeacherFor ?? '',
    userId: data.userId ?? null,
  };
}

export interface TeacherPageParams {
  page?: number;
  size?: number;
  search?: string;
  classTeacherOnly?: boolean;
}

export async function getTeachersPage(params: TeacherPageParams = {}) {
  const query = new URLSearchParams();
  query.set('page', String(params.page ?? 0));
  query.set('size', String(params.size ?? 10));
  if (params.search) query.set('search', params.search);
  if (params.classTeacherOnly) query.set('classTeacherOnly', 'true');

  const response = await fetch(`${TEACHERS_URL}?${query.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    return { content: [] as Teacher[], totalElements: 0, totalPages: 0, number: 0, size: params.size ?? 10 };
  }
  const data = await response.json();
  return {
    content: Array.isArray(data?.content) ? data.content.map(normalizeTeacher) : [],
    totalElements: data?.totalElements ?? 0,
    totalPages: data?.totalPages ?? 0,
    number: data?.number ?? 0,
    size: data?.size ?? (params.size ?? 10),
  };
}

export async function getTeachers(): Promise<Teacher[]> {
  const data = await getTeachersPage({ page: 0, size: 100 });
  return data.content;
}

export async function getTeacherById(id: string | number): Promise<Teacher | null> {
  const response = await fetch(`${ADMIN_TEACHERS_URL}/${id}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return normalizeTeacher(data);
}

export async function getCurrentTeacher(): Promise<Teacher> {
  const response = await fetch(`${TEACHERS_URL}/me`, {
    headers: getAuthHeaders(),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('Your session has expired or you do not have permission. Please log in again.');
  }
  if (response.status === 404) {
    throw new Error('Teacher profile not found for this login account. Please contact your administrator.');
  }
  if (!response.ok) {
    throw new Error('Failed to load teacher profile from the server.');
  }
  const data = await response.json();
  return normalizeTeacher(data);
}

export async function updateCurrentTeacher(
  payload: TeacherSelfUpdatePayload
): Promise<Teacher> {
  const response = await fetch(`${TEACHERS_URL}/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401 || response.status === 403) {
    throw new Error('Your session has expired or you do not have permission. Please log in again.');
  }
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to update teacher profile.');
  }
  return normalizeTeacher(data);
}

function normalizeClassStudent(data: Partial<ClassStudent>): ClassStudent {
  return {
    id: data.id ?? 0,
    idCardNumber: data.idCardNumber ?? '',
    firstName: data.firstName ?? '',
    lastName: data.lastName ?? '',
    fullName: data.fullName ?? '',
    studentClass: data.studentClass ?? '',
    gender: data.gender ?? '',
    dateOfBirth: data.dateOfBirth ?? null,
    phoneNumber: data.phoneNumber ?? '',
    fatherName: data.fatherName ?? '',
    motherName: data.motherName ?? '',
    address: data.address ?? '',
    attendancePercentage:
      typeof data.attendancePercentage === 'number' ? data.attendancePercentage : null,
    attendancePresentDays: data.attendancePresentDays ?? 0,
    attendanceTotalDays: data.attendanceTotalDays ?? 0,
    examPercentage:
      typeof data.examPercentage === 'number' ? data.examPercentage : null,
    examCount: data.examCount ?? 0,
    representativeRole: data.representativeRole ?? null,
    representativeRoleLabel: data.representativeRoleLabel ?? null,
  };
}

function normalizeClassStudentsResponse(data: Partial<ClassStudentsResponse> | null): ClassStudentsResponse {
  const students = Array.isArray(data?.students)
    ? data.students.map(normalizeClassStudent)
    : [];
  const representatives: ClassRepresentative[] = Array.isArray(data?.representatives)
    ? data.representatives
    : [];
  return {
    classTeacherFor: data?.classTeacherFor ?? '',
    students,
    representatives,
  };
}

export async function getMyClassStudents(): Promise<ClassStudentsResponse> {
  const response = await fetch(`${TEACHERS_URL}/me/students`, {
    headers: getAuthHeaders(),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('Your session has expired or you do not have permission. Please log in again.');
  }
  if (response.status === 404) {
    throw new Error('Teacher profile not found for this login account.');
  }
  if (!response.ok) {
    throw new Error('Failed to load assigned class students.');
  }
  const data = await response.json();
  return normalizeClassStudentsResponse(data);
}

export async function updateMyClassStudent(
  studentId: number,
  payload: UpdateClassStudentPayload
): Promise<ClassStudent> {
  const response = await fetch(`${TEACHERS_URL}/me/students/${studentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401 || response.status === 403) {
    throw new Error('Your session has expired or you do not have permission. Please log in again.');
  }
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to update student details.');
  }
  return normalizeClassStudent(data);
}

export async function assignClassRepresentative(
  payload: AssignRepresentativePayload
): Promise<ClassStudentsResponse> {
  const response = await fetch(`${TEACHERS_URL}/me/representatives`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401 || response.status === 403) {
    throw new Error('Your session has expired or you do not have permission. Please log in again.');
  }
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to update class representative.');
  }
  return normalizeClassStudentsResponse(data);
}

export async function createTeacher(payload: Record<string, unknown>): Promise<Teacher> {
  const response = await fetch(ADMIN_TEACHERS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to add teacher.');
  }
  return normalizeTeacher(data);
}

export async function updateTeacher(id: string | number, payload: Record<string, unknown>): Promise<Teacher> {
  const response = await fetch(`${ADMIN_TEACHERS_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to update teacher.');
  }
  return normalizeTeacher(data);
}

export async function deleteTeacher(id: string | number): Promise<void> {
  const response = await fetch(`${ADMIN_TEACHERS_URL}/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to delete teacher.');
  }
}
