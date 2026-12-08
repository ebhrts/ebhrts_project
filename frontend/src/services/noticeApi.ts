import type { Notice } from '../types/notice';
import { getAuthHeaders } from './authService';

const API_BASE_URL = 'http://localhost:8080/api/notices';

async function buildApiError(response: Response, fallbackPrefix: string): Promise<Error> {
  const body = await response.json().catch(() => null);
  const detail =
    (body && typeof body.message === 'string' && body.message.trim()) ||
    (body && typeof body.error === 'string' && body.error.trim()) ||
    response.statusText ||
    `HTTP ${response.status}`;
  return new Error(`${fallbackPrefix}: ${detail}`);
}

// 1. Fetch paginated notices from Spring Boot
export const getNoticesPage = async (page = 0, size = 10) => {
  const response = await fetch(`${API_BASE_URL}?page=${page}&size=${size}`, {
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!response.ok) {
    throw await buildApiError(response, 'Failed to fetch notices');
  }
  return response.json();
};

export const getNotices = async (): Promise<Notice[]> => {
  const data = await getNoticesPage(0, 100);
  return Array.isArray(data?.content) ? data.content : [];
};

// 2. Post a new notice to Spring Boot
export const createNotice = async (
  noticeData: Omit<Notice, 'id'>
): Promise<Notice> => {
  const response = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(noticeData),
  });

  if (!response.ok) {
    throw await buildApiError(response, 'Failed to create notice');
  }

  return response.json();
};

// 3. Update an existing notice in Spring Boot
export const updateNotice = async (
  id: string,
  noticeData: Omit<Notice, 'id'>
): Promise<Notice> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(noticeData),
  });

  if (!response.ok) {
    throw await buildApiError(response, 'Failed to update notice');
  }

  return response.json();
};

// 4. Delete a notice in Spring Boot
export const deleteNotice = async (id: string): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'DELETE',
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw await buildApiError(response, 'Failed to delete notice');
  }
};
