import { getAuthHeaders } from './authService';

const DASHBOARD_STATS_URL = 'http://localhost:8080/api/dashboard/stats';
const ADMIN_PROFILE_URL = 'http://localhost:8080/api/admin/profile';
const ADMISSIONS_URL = 'http://localhost:8080/api/admin/admissions';
 const TEACHERS_URL = 'http://localhost:8080/api/admin/teachers';

export interface DashboardStats {
  totalAdmissions: number;
  totalTeachers: number;
  totalStudents: number;
}

export interface AdminProfile {
  name: string;
  email: string;
  subject: string;
}

export interface AdminProfileUpdatePayload {
  name: string;
  email: string;
  mobile: string;
  password?: string;
}

export async function getDashboardStats(): Promise<DashboardStats | null> {
  const response = await fetch(DASHBOARD_STATS_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  return response.json();
}

export async function getAdminProfile(): Promise<AdminProfile | null> {
  const response = await fetch(ADMIN_PROFILE_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  return response.json();
}

export async function updateAdminProfile(
  payload: AdminProfileUpdatePayload
): Promise<AdminProfile> {
  const response = await fetch(ADMIN_PROFILE_URL, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update profile.');
  }
  return data;
}

export async function submitAdmission(payload: Record<string, unknown>) {
  const response = await fetch(ADMISSIONS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to submit admission.');
  }
  return data;
}

export async function createTeacher(payload: Record<string, unknown>) {
  const response = await fetch(TEACHERS_URL, {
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

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface AdmissionPageParams {
  page?: number;
  size?: number;
  search?: string;
  studentClass?: string;
  gender?: string;
  status?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export async function getAdmissionsPage(params: AdmissionPageParams = {}): Promise<PageResponse<any>> {
  const query = new URLSearchParams();
  query.set('page', String(params.page ?? 0));
  query.set('size', String(params.size ?? 10));
  if (params.search) query.set('search', params.search);
  if (params.studentClass) query.set('studentClass', params.studentClass);
  if (params.gender) query.set('gender', params.gender);
  if (params.status) query.set('status', params.status);
  if (params.sortBy) query.set('sortBy', params.sortBy);
  if (params.sortDir) query.set('sortDir', params.sortDir);

  const response = await fetch(`${ADMISSIONS_URL}?${query.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    return { content: [], totalElements: 0, totalPages: 0, number: 0, size: params.size ?? 10 };
  }
  return response.json();
}

export async function getPendingAdmissionsCount(): Promise<number> {
  const response = await fetch(`${ADMISSIONS_URL}/pending-count`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return 0;
  const data = await response.json().catch(() => null);
  return typeof data?.count === 'number' ? data.count : 0;
}

export async function getAdmissions() {
  const data = await getAdmissionsPage({ page: 0, size: 100 });
  return data.content;
}

export async function getAdmissionById(id: string | number) {
  const response = await fetch(`${ADMISSIONS_URL}/${id}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  return response.json();
}

export async function updateAdmission(id: string | number, payload: Record<string, unknown>) {
  const response = await fetch(`${ADMISSIONS_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to update student.');
  }
  return data;
}

export async function approveAdmission(id: string | number) {
  const response = await fetch(`${ADMISSIONS_URL}/${id}/approve`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to approve admission.');
  }
  return data;
}

export async function deleteAdmission(id: string | number) {
  const response = await fetch(`${ADMISSIONS_URL}/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error('Failed to delete student.');
  }
}
