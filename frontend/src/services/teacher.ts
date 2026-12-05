import type { Teacher } from '../types/Teacher';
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

export async function getTeachers(): Promise<Teacher[]> {
  const response = await fetch(TEACHERS_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data) ? data.map(normalizeTeacher) : [];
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

export async function createTeacher(payload: Record<string, unknown>) {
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
  return data;
}

export async function updateTeacher(id: string | number, payload: Record<string, unknown>) {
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
  return data;
}
