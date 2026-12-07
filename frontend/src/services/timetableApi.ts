import { getAuthHeaders } from "./authService";

const API_BASE_URL = "http://localhost:8080/api/timetable";
const STUDENT_ME_URL = "http://localhost:8080/api/students/me";

export interface TimetablePeriod {
  id: number | null;
  className: string;
  dayOfWeek: string;
  periodNumber: number;
  startTime?: string;
  endTime?: string;
  timing: string;
  subject: string;
  teacherId?: number | null;
  teacherName: string;
  substituteTeacherName: string;
  effectiveTeacherName: string;
  academicYear?: string;
}

export interface DaySchedule {
  day: string;
  periods: TimetablePeriod[];
}

export interface ClassTimetableResponse {
  className: string;
  academicYear: string;
  shortBreak: string;
  lunchBreak: string;
  timings: string[];
  days: DaySchedule[];
}

export interface TeacherPeriod {
  dayOfWeek: string;
  periodNumber: number;
  startTime?: string;
  endTime?: string;
  timing: string;
  className: string;
  subject: string;
  substitute: boolean;
}

export interface TeacherScheduleResponse {
  teacherName: string;
  academicYear: string;
  shortBreak: string;
  lunchBreak: string;
  workingDays: number;
  totalPeriods: number;
  assignedClassCount: number;
  assignedClasses: string[];
  timings: string[];
  periods: TeacherPeriod[];
}

export interface AvailableTeachersResponse {
  className: string;
  dayOfWeek: string;
  periodNumber: number;
  timing: string;
  subject: string;
  absentTeacher: string;
  currentSubstitute: string;
  availableTeachers: string[];
}

export interface TeacherOption {
  id: number;
  employeeCode: string;
  fullName: string;
  subjects: string[];
  classTeacherFor: string;
}

export interface PeriodTiming {
  periodNumber: number;
  startTime: string;
  endTime: string;
  timing: string;
}

export interface SubjectTeacherMapping {
  subject: string;
  teacherId: number | null;
  teacherName: string;
  assigned: boolean;
  matchingTeachers?: string[];
}

export interface TimetableMetadataResponse {
  academicYear: string;
  shortBreak: string;
  lunchBreak: string;
  classes: string[];
  days: string[];
  timings: string[];
  teachers: string[];
  scheduledTeachers?: string[];
  teacherDetails: TeacherOption[];
  commonSubjects: string[];
  subjectsByClass: Record<string, string[]>;
  periodTimings?: PeriodTiming[];
  subjectMappings?: SubjectTeacherMapping[];
  subjectTeacherMap?: Record<string, SubjectTeacherMapping>;
  subjectMappingsByClass?: Record<string, Record<string, SubjectTeacherMapping>>;
}

export interface AbsentCoverageSlot {
  className: string;
  dayOfWeek: string;
  periodNumber: number;
  timing: string;
  subject: string;
  currentSubstitute: string;
  freeTeachers: string[];
}

export interface AbsentCoverageResponse {
  absentTeacherName: string;
  dayOfWeek: string;
  totalAffectedPeriods: number;
  slots: AbsentCoverageSlot[];
}

export interface AbsentReplacementResult {
  absentTeacherName: string;
  dayOfWeek: string;
  totalAffectedPeriods: number;
  coveredPeriods: number;
  uncoveredPeriods: number;
  coveredSlots: TimetablePeriod[];
  uncoveredMessages: string[];
}

async function parseJsonOrThrow<T>(response: Response, fallbackMessage: string): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && typeof data.message === "string" && data.message.trim()) ||
      (data && typeof data.error === "string" && data.error.trim()) ||
      `${fallbackMessage} (HTTP ${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function getTimetableMetadata(): Promise<TimetableMetadataResponse> {
  const response = await fetch(`${API_BASE_URL}/metadata`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<TimetableMetadataResponse>(response, "Failed to load timetable metadata");
}

export async function getClassTimetable(className: string): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/class/${encodeURIComponent(className)}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to load class timetable");
}

export async function getAllClassTimetables(): Promise<ClassTimetableResponse[]> {
  const response = await fetch(`${API_BASE_URL}/classes`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ClassTimetableResponse[]>(response, "Failed to load all class timetables");
}

export async function getMyStudentTimetable(): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/student/me`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to load student class timetable");
}

export async function getMyTeacherTimetable(): Promise<TeacherScheduleResponse> {
  const response = await fetch(`${API_BASE_URL}/teacher/me`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<TeacherScheduleResponse>(response, "Failed to load your teacher timetable");
}

export async function generateAllTimetables(payload: {
  commonPeriod1: number;
  commonSubject1: string;
  commonPeriod2: number;
  commonSubject2: string;
}): Promise<ClassTimetableResponse[]> {
  const response = await fetch(`${API_BASE_URL}/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ClassTimetableResponse[]>(response, "Failed to generate timetables");
}

export async function getTeacherSchedule(teacherName: string): Promise<TeacherScheduleResponse> {
  const response = await fetch(`${API_BASE_URL}/teacher/${encodeURIComponent(teacherName)}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<TeacherScheduleResponse>(response, "Failed to load teacher schedule");
}

export async function getAvailableTeachers(
  className: string,
  dayOfWeek: string,
  periodNumber: number
): Promise<AvailableTeachersResponse> {
  const params = new URLSearchParams({
    className,
    dayOfWeek,
    periodNumber: String(periodNumber),
  });
  const response = await fetch(`${API_BASE_URL}/teachers/available?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<AvailableTeachersResponse>(response, "Failed to load available teachers");
}

export async function createTimetableSlot(payload: {
  className: string;
  dayOfWeek: string;
  periodNumber: number;
  startTime?: string;
  endTime?: string;
  subject: string;
  teacherId?: number | null;
  teacherName?: string;
}): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/slots`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to create timetable entry");
}

export async function editTimetableSlot(
  id: number,
  payload: {
    className: string;
    dayOfWeek: string;
    periodNumber: number;
    startTime?: string;
    endTime?: string;
    subject: string;
    teacherId?: number | null;
    teacherName?: string;
  }
): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/slots/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to update timetable entry");
}

export async function deleteTimetableSlot(id: number): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/slots/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to delete timetable entry");
}

export async function updateTimetablePeriod(payload: {
  id?: number | null;
  className: string;
  dayOfWeek: string;
  periodNumber: number;
  startTime?: string;
  endTime?: string;
  subject: string;
  teacherId?: number | null;
  teacherName: string;
  allowOverwrite?: boolean;
}): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/period`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to update period");
}

export async function deleteTimetablePeriod(
  className: string,
  dayOfWeek: string,
  periodNumber: number
): Promise<ClassTimetableResponse> {
  const params = new URLSearchParams({
    className,
    dayOfWeek,
    periodNumber: String(periodNumber),
  });
  const response = await fetch(`${API_BASE_URL}/period?${params.toString()}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to remove period");
}

export async function swapTimetablePeriods(payload: {
  className: string;
  dayOfWeek: string;
  period1: number;
  period2: number;
}): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/swap`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to swap periods");
}

export async function resetClassTimetable(className: string): Promise<ClassTimetableResponse> {
  const response = await fetch(`${API_BASE_URL}/class/${encodeURIComponent(className)}/reset`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ClassTimetableResponse>(response, "Failed to clear timetable");
}

export async function assignSubstituteTeacher(payload: {
  className: string;
  dayOfWeek: string;
  periodNumber: number;
  substituteTeacherName: string;
}): Promise<TimetablePeriod> {
  const response = await fetch(`${API_BASE_URL}/substitute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<TimetablePeriod>(response, "Failed to assign substitute teacher");
}

export async function resetSubstituteTeacher(
  className: string,
  dayOfWeek: string,
  periodNumber: number
): Promise<TimetablePeriod> {
  const params = new URLSearchParams({
    className,
    dayOfWeek,
    periodNumber: String(periodNumber),
  });
  const response = await fetch(`${API_BASE_URL}/substitute?${params.toString()}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<TimetablePeriod>(response, "Failed to reset substitute teacher");
}

export async function getAbsentCoverage(
  teacherName: string,
  dayOfWeek = "ALL"
): Promise<AbsentCoverageResponse> {
  const params = new URLSearchParams({ teacherName, dayOfWeek });
  const response = await fetch(`${API_BASE_URL}/absent-coverage?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<AbsentCoverageResponse>(response, "Failed to load absent teacher coverage");
}

export async function replaceAbsentWithFree(payload: {
  absentTeacherName: string;
  dayOfWeek: string;
}): Promise<AbsentReplacementResult> {
  const response = await fetch(`${API_BASE_URL}/absent/replace-with-free`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AbsentReplacementResult>(
    response,
    "Failed to replace absent teacher with free teachers"
  );
}

export async function allocateTeacherForAbsent(payload: {
  absentTeacherName: string;
  replacementTeacherName: string;
  dayOfWeek: string;
  permanent: boolean;
}): Promise<AbsentReplacementResult> {
  const response = await fetch(`${API_BASE_URL}/absent/allocate-teacher`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AbsentReplacementResult>(
    response,
    "Failed to allocate replacement teacher"
  );
}

export async function restoreAbsentTeacher(
  teacherName: string,
  dayOfWeek = "ALL"
): Promise<AbsentReplacementResult> {
  const params = new URLSearchParams({ teacherName, dayOfWeek });
  const response = await fetch(`${API_BASE_URL}/absent/restore?${params.toString()}`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<AbsentReplacementResult>(
    response,
    "Failed to restore original teacher"
  );
}

export async function getCurrentStudentClass(): Promise<string | null> {
  const response = await fetch(STUDENT_ME_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  return data && typeof data.studentClass === "string" && data.studentClass.trim()
    ? data.studentClass.trim()
    : null;
}
