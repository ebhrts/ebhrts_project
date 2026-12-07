import { getAuthHeaders } from "./authService";

const DIARY_API_BASE = "http://localhost:8080/api/student/diary";

export interface DiaryEntryDto {
  id: number;
  studentId: number;
  diaryDate: string;
  dayName: string;
  diaryContent: string;
  createdAt: string;
  updatedAt: string;
}

export interface TodayDiaryResponse {
  todayDate: string;
  todayDayName: string;
  exists: boolean;
  entry: DiaryEntryDto | null;
}

export interface SearchDiaryResponse {
  date: string;
  dayName: string;
  exists: boolean;
  entry: DiaryEntryDto | null;
  message?: string;
}

export async function getTodayDiaryEntry(): Promise<TodayDiaryResponse> {
  const res = await fetch(`${DIARY_API_BASE}/today`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || `Failed to load today's diary (${res.status})`);
  }
  return data as TodayDiaryResponse;
}

export async function searchDiaryEntryByDate(date: string): Promise<SearchDiaryResponse> {
  const params = new URLSearchParams({ date });
  const res = await fetch(`${DIARY_API_BASE}?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || `Failed to search diary (${res.status})`);
  }
  return data as SearchDiaryResponse;
}

export async function createTodayDiaryEntry(diaryContent: string): Promise<DiaryEntryDto> {
  const res = await fetch(DIARY_API_BASE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ diaryContent }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || (data && data.success === false)) {
    throw new Error(data?.message || `Failed to save diary entry (${res.status})`);
  }
  return data as DiaryEntryDto;
}

export async function updateDiaryEntry(
  id: number,
  diaryContent: string
): Promise<DiaryEntryDto> {
  const res = await fetch(`${DIARY_API_BASE}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ diaryContent }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || (data && data.success === false)) {
    throw new Error(data?.message || `Failed to update diary entry (${res.status})`);
  }
  return data as DiaryEntryDto;
}

export async function deleteDiaryEntry(id: number): Promise<void> {
  const res = await fetch(`${DIARY_API_BASE}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || (data && data.success === false)) {
    throw new Error(data?.message || `Failed to delete diary entry (${res.status})`);
  }
}
