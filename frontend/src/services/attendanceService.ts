import type {
  Attendance,
  AttendanceConcern,
  AttendanceCorrectionAudit,
  AttendanceData,
  AttendanceStatus,
  ConcernStatus,
  StudentAssignedTeacher,
  TeacherAssignedClass,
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

async function extractErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  const text = await response.text().catch(() => "");
  if (!text) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(text) as { message?: string };
    if (parsed && typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Non-JSON response; return plain text below
  }
  return text;
}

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
 * Get the logged-in teacher's assigned class
 * Backend: GET /api/attendance/teacher/assigned-class
 */
export async function getTeacherAssignedClassApi(): Promise<TeacherAssignedClass> {
  const response = await fetch(`${ATTENDANCE_API_URL}/teacher/assigned-class`, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to load assigned class (${response.status} ${response.statusText}).`
      )
    );
  }

  return (await response.json()) as TeacherAssignedClass;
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
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to fetch class attendance (${response.status} ${response.statusText}).`
      )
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
      await extractErrorMessage(
        response,
        `Failed to fetch attendance (${response.status} ${response.statusText}).`
      )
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
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to save attendance (${response.status} ${response.statusText}).`
      )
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
  month: string,
  year?: number
): Promise<MonthlyReportData> {
  const params = new URLSearchParams({
    className: className.trim(),
    month: month.trim(),
  });
  if (year !== undefined) {
    params.set("year", String(year));
  }

  const response = await fetch(
    `${ATTENDANCE_API_URL}/report/monthly?${params.toString()}`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to fetch monthly attendance report (${response.status} ${response.statusText}).`
      )
    );
  }

  return (await response.json()) as MonthlyReportData;
}

/**
 * Get the assigned class teacher for the authenticated student
 */
export async function getStudentAssignedTeacherApi(): Promise<StudentAssignedTeacher> {
  const response = await fetch(`${ATTENDANCE_API_URL}/student/assigned-teacher`, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to load assigned teacher (${response.status} ${response.statusText}).`
      )
    );
  }

  return (await response.json()) as StudentAssignedTeacher;
}

/**
 * Submit an attendance concern (Student)
 */
export async function createAttendanceConcernApi(
  attendanceId: number,
  description: string
): Promise<AttendanceConcern> {
  const response = await fetch(`${ATTENDANCE_API_URL}/concerns`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ attendanceId, description }),
  });

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to submit concern (${response.status} ${response.statusText}).`
      )
    );
  }

  return (await response.json()) as AttendanceConcern;
}

/**
 * Get concerns submitted by the authenticated student
 */
export async function getMyAttendanceConcernsApi(): Promise<AttendanceConcern[]> {
  const response = await fetch(`${ATTENDANCE_API_URL}/concerns/my`, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to load concerns (${response.status} ${response.statusText}).`
      )
    );
  }

  const data: unknown = await response.json();
  return Array.isArray(data) ? (data as AttendanceConcern[]) : [];
}

/**
 * Get concerns for students in the authenticated teacher's assigned class
 */
export async function getTeacherAttendanceConcernsApi(): Promise<AttendanceConcern[]> {
  const response = await fetch(`${ATTENDANCE_API_URL}/concerns/teacher`, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to load student concerns (${response.status} ${response.statusText}).`
      )
    );
  }

  const data: unknown = await response.json();
  return Array.isArray(data) ? (data as AttendanceConcern[]) : [];
}

/**
 * Update concern status and teacher response
 */
export async function updateAttendanceConcernApi(
  concernId: number,
  status: Exclude<ConcernStatus, "PENDING">,
  teacherResponse?: string
): Promise<AttendanceConcern> {
  const response = await fetch(
    `${ATTENDANCE_API_URL}/concerns/${encodeURIComponent(String(concernId))}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ status, teacherResponse }),
    }
  );

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to update concern (${response.status} ${response.statusText}).`
      )
    );
  }

  return (await response.json()) as AttendanceConcern;
}

/**
 * Correct an ABSENT attendance record to PRESENT from a concern
 */
export async function correctAttendanceFromConcernApi(
  concernId: number,
  correctionReason: string,
  teacherResponse?: string
): Promise<AttendanceConcern> {
  const response = await fetch(
    `${ATTENDANCE_API_URL}/concerns/${encodeURIComponent(String(concernId))}/correct`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ correctionReason, teacherResponse }),
    }
  );

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to correct attendance (${response.status} ${response.statusText}).`
      )
    );
  }

  return (await response.json()) as AttendanceConcern;
}

/**
 * Get audit history for a concern's attendance record
 */
export async function getConcernAuditHistoryApi(
  concernId: number
): Promise<AttendanceCorrectionAudit[]> {
  const response = await fetch(
    `${ATTENDANCE_API_URL}/concerns/${encodeURIComponent(String(concernId))}/audit`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(
        response,
        `Failed to load audit history (${response.status} ${response.statusText}).`
      )
    );
  }

  const data: unknown = await response.json();
  return Array.isArray(data) ? (data as AttendanceCorrectionAudit[]) : [];
}
