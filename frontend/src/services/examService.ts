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
  examId?: number;
  examName: string;
  date: string;
  subjects: SubjectMark[];
}

export interface ExamPermission {
  canCreateExam: boolean;
  classTeacher: boolean;
  assignedClass: string | null;
  assignedSection: string | null;
  classTeacherFor: string | null;
  message: string;
}

export interface SubjectPerformance {
  examId: number;
  subject: string;
  maxMarks: number;
  averageMarks: number;
  averagePercentage: number;
  highestMarks: number | null;
  lowestMarks: number | null;
  evaluatedCount: number;
  passedCount: number;
  failedCount: number;
  absentCount: number;
  incompleteCount: number;
}

export interface PerformanceBucket {
  label: string;
  count: number;
}

export interface ClassPerformanceAnalytics {
  examName: string;
  className: string;
  section: string;
  examDate: string;
  totalStudents: number;
  evaluatedStudents: number;
  passedCount: number;
  failedCount: number;
  absentCount: number;
  incompleteCount: number;
  classAveragePercentage: number;
  highestMarks: number | null;
  highestTotalMaxMarks: number | null;
  lowestMarks: number | null;
  lowestTotalMaxMarks: number | null;
  passPercentage: number;
  failPercentage: number;
  hasMarksData: boolean;
  subjectWisePerformance: SubjectPerformance[];
  distribution: PerformanceBucket[];
}

export interface MeritListEntry {
  studentId: number;
  rollNumber: string;
  studentName: string;
  className: string;
  section: string;
  totalMarksObtained: number;
  totalMaxMarks: number;
  percentage: number;
  overallGrade: string;
  resultStatus: string;
  rank: number;
}

export interface ExcludedStudent {
  studentId: number;
  rollNumber: string;
  studentName: string;
  reason: 'ABSENT' | 'INCOMPLETE' | 'FAIL';
  completedSubjects: number;
  totalSubjects: number;
}

export interface MeritListResponse {
  examName: string;
  className: string;
  section: string;
  totalStudents: number;
  rankedCount: number;
  absentCount: number;
  incompleteCount: number;
  topPerformers: MeritListEntry[];
  fullMeritList: MeritListEntry[];
  excludedStudents: ExcludedStudent[];
}

export interface ReportCardSubject {
  subject: string;
  maxMarks: number;
  marksObtained: number | null;
  percentage: number | null;
  grade: string;
  status: string;
  remarks: string | null;
}

export interface ReportCardData {
  schoolName: string;
  academicYear: string;
  studentId: number;
  studentName: string;
  rollNumber: string;
  className: string;
  section: string;
  examName: string;
  examDate: string;
  subjects: ReportCardSubject[];
  totalMarksObtained: number;
  totalMaxMarks: number;
  overallPercentage: number;
  overallGrade: string;
  resultStatus: string;
  rank: number | null;
  teacherRemarks: string | null;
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

export async function getExamPermissions(): Promise<ExamPermission> {
  const response = await fetch(`${EXAM_API_URL}/permissions`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    return {
      canCreateExam: false,
      classTeacher: false,
      assignedClass: null,
      assignedSection: null,
      classTeacherFor: null,
      message: 'Unable to verify exam creation permissions.',
    };
  }
  return response.json();
}

export async function getClassPerformanceAnalytics(
  examName: string,
  className: string,
  section: string
): Promise<ClassPerformanceAnalytics> {
  const params = new URLSearchParams({ examName, className, section });
  const response = await fetch(`${EXAM_API_URL}/analytics?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load class performance analytics'));
  }
  return response.json();
}

export async function getMeritList(
  examName: string,
  className: string,
  section: string
): Promise<MeritListResponse> {
  const params = new URLSearchParams({ examName, className, section });
  const response = await fetch(`${EXAM_API_URL}/merit-list?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load merit list'));
  }
  return response.json();
}

export async function getTeacherReportCard(
  examName: string,
  className: string,
  section: string,
  studentId: number
): Promise<ReportCardData> {
  const params = new URLSearchParams({
    examName,
    className,
    section,
    studentId: String(studentId),
  });
  const response = await fetch(`${EXAM_API_URL}/report-card?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load report card'));
  }
  return response.json();
}

export async function getStudentMarksheet(examName: string): Promise<ReportCardData> {
  const params = new URLSearchParams({ examName });
  const response = await fetch(`${EXAM_API_URL}/student/marksheet?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to load marksheet'));
  }
  return response.json();
}
