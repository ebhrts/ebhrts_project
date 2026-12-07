import type { Exam, ExamStatus } from '../types/exam';
import { getAuthHeaders } from './authService';

const EXAM_API_URL = 'http://localhost:8080/api/exams';

export interface ExamPayload {
  name: string;
  className: string;
  section: string;
  subject: string;
  examDate: string;
  totalMarks: number;
  duration: number;
  status?: ExamStatus;
}

export interface StudentMarkRow {
  studentId: number;
  rollNumber: string;
  studentName: string;
  className: string;
  section: string;
  marksObtained: number | null;
  totalMarks: number;
  percentage: number | null;
  grade: string | null;
  remarks: string | null;
}

export interface BatchMarkEntry {
  studentId: number;
  marksObtained: number;
  remarks: string;
}

export interface SubjectMark {
  subject: string;
  marks: number;
  maxMarks: number;
}

export interface StudentExamResultView {
  examName: string;
  date: string;
  subjects: SubjectMark[];
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  const text = await response.text().catch(() => '');
  if (!text) return fallback;
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // keep raw text
  }
  return text;
}

export async function getExams(): Promise<Exam[]> {
  const response = await fetch(EXAM_API_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load examinations'));
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function getExamById(id: number): Promise<Exam> {
  const response = await fetch(`${EXAM_API_URL}/${id}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load examination'));
  }
  return response.json();
}

export async function getExamsByClass(className: string, section: string): Promise<Exam[]> {
  const params = new URLSearchParams({ className, section });
  const response = await fetch(`${EXAM_API_URL}/class?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load examinations'));
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function createExam(payload: ExamPayload): Promise<Exam> {
  const response = await fetch(EXAM_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to create examination'));
  }
  return response.json();
}

export async function updateExam(id: number, payload: ExamPayload): Promise<Exam> {
  const response = await fetch(`${EXAM_API_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to update examination'));
  }
  return response.json();
}

export async function deleteExam(id: number): Promise<void> {
  const response = await fetch(`${EXAM_API_URL}/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to delete examination'));
  }
}

export async function getStudentsForExam(examId: number | string): Promise<StudentMarkRow[]> {
  const response = await fetch(`${EXAM_API_URL}/${examId}/students`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load students for this exam'));
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function saveMarksBatch(
  examId: number | string,
  entries: BatchMarkEntry[]
): Promise<StudentMarkRow[]> {
  const response = await fetch(`${EXAM_API_URL}/${examId}/marks/batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(entries),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to save marks'));
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function getStudentExamResults(): Promise<StudentExamResultView[]> {
  const response = await fetch(`${EXAM_API_URL}/student`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    return [];
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}
