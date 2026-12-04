import type { Notice } from '../types/notice';
import { getAuthHeaders } from './authService';

const API_BASE_URL = 'http://localhost:8080/api/notices';

// 1. Fetch all notices from Spring Boot
export const getNotices = async (): Promise<Notice[]> => {
  const response = await fetch(API_BASE_URL, {
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch notices: ${response.statusText}`);
  }
  return response.json();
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
    throw new Error(`Failed to create notice: ${response.statusText}`);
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
    throw new Error(`Failed to update notice: ${response.statusText}`);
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
    throw new Error(`Failed to delete notice: ${response.statusText}`);
  }
};
