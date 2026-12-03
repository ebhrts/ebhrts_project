import { getAuthHeaders } from './authService';

const DASHBOARD_STATS_URL = 'http://localhost:8080/api/dashboard/stats';
const ADMIN_PROFILE_URL = 'http://localhost:8080/api/admin/profile';

export interface DashboardStats {
  totalAdmissions: number;
  totalTeachers: number;
  totalStudents: number;
}

export interface AdminProfile {
  name: string;
  email: string;
  subject: string;
  mobile: string;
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
