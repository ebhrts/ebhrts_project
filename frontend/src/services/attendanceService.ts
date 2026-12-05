import type {
  Attendance,
  AttendanceData,
  AttendanceStatus,
} from "../types/attendance";
import { getAuthHeaders } from "./authService";

/**
 * Attendance record returned by Spring Boot
 */
export interface AttendanceRecord {
  id?: number;
  studentId?: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  markedBy?: number | null;
}

/**
 * Request body for saving attendance
 */
export interface SaveAttendanceRequest {
  attendanceDate: string;
  markedBy: number | null;
  records: {
    studentId: number;
    status: AttendanceStatus;
  }[];
}

export interface MonthlyStudentReportItem {
  studentId: number;
  rollNo: string;
  studentName: string;
  className: string;
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  attendancePercentage: number;
}

export interface MonthlyReportData {
  className: string;
  month: string;
  totalStudents: number;
  totalSchoolDays: number;
  presentRecords: number;
  absentRecords: number;
  averageAttendance: number;
  students: MonthlyStudentReportItem[];
}

const ATTENDANCE_API_URL = "http://localhost:8080/api/attendance";

/**
 * Get student attendance summary
 */
export async function getStudentAttendance(
  month: string
): Promise<AttendanceData> {
  try {
    const response = await fetch(
      `${ATTENDANCE_API_URL}/student?month=${encodeURIComponent(month)}`,
      {
        headers: {
          ...getAuthHeaders(),
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch attendance: ${response.statusText}`);
    }

    return (await response.json()) as AttendanceData;
  } catch {
    return {
      student: {
        studentId: "",
        name: "",
        className: "",
      },
      summary: {
        workingDays: 0,
        presentDays: 0,
        absentDays: 0,
        percentage: 0,
      },
      records: [],
    };
  }
}

/**
 * Get students and their attendance status for a class and date
 * Backend: GET /api/attendance/class?className=...&date=...
 */
export async function getClassAttendanceApi(
  className: string,
  date: string
): Promise<Attendance[]> {
  if (!className.trim()) {
    return [];
  }

  const params = new URLSearchParams({
    className: className.trim(),
    date,
  });

  const response = await fetch(
    `${ATTENDANCE_API_URL}/class?${params.toString()}`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(
      responseText ||
        `Failed to fetch class attendance (${response.status} ${response.statusText}).`
    );
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Unexpected class attendance API response.");
  }

  return data as Attendance[];
}

/**
 * Get attendance history for a particular student
 * Backend: GET /api/attendance/student/{studentId}
 */
export async function getStudentAttendanceHistory(
  studentId: number
): Promise<AttendanceRecord[]> {
  if (!Number.isFinite(studentId) || studentId <= 0) {
    throw new Error("A valid student ID is required.");
  }

  const response = await fetch(
    `${ATTENDANCE_API_URL}/student/${encodeURIComponent(String(studentId))}`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch attendance (${response.status} ${response.statusText}).`
    );
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Unexpected attendance API response.");
  }

  return data as AttendanceRecord[];
}

/**
 * Save teacher attendance
 * Backend: POST /api/attendance/save
 */
export async function saveAttendanceApi(
  request: SaveAttendanceRequest
): Promise<unknown> {
  const response = await fetch(`${ATTENDANCE_API_URL}/save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const responseText = await response.text();

    throw new Error(
      responseText ||
        `Failed to save attendance (${response.status} ${response.statusText}).`
    );
  }

  const responseText = await response.text();

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

/**
 * Get monthly attendance report for a class and month
 * Backend: GET /api/attendance/report/monthly?className=...&month=YYYY-MM
 */
export async function getMonthlyAttendanceReportApi(
  className: string,
  month: string
): Promise<MonthlyReportData> {
  const params = new URLSearchParams({
    className: className.trim(),
    month: month.trim(),
  });

  const response = await fetch(
    `${ATTENDANCE_API_URL}/report/monthly?${params.toString()}`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(
      responseText ||
        `Failed to fetch monthly attendance report (${response.status} ${response.statusText}).`
    );
  }

  return (await response.json()) as MonthlyReportData;
}
