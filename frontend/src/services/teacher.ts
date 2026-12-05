import { getAuthHeaders } from './authService';

const TEACHERS_URL = 'http://localhost:8080/api/teachers';
const ADMIN_TEACHERS_URL = 'http://localhost:8080/api/admin/teachers';

export async function getTeachers() {
  const response = await fetch(TEACHERS_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return [];
  return response.json();
}

export async function getCurrentTeacher() {
  const response = await fetch(`${TEACHERS_URL}/me`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  return response.json();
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
