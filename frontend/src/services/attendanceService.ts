
const API_URL = "http://localhost:8080/api/attendance";

// =====================================
// ATTENDANCE TYPES
// =====================================

export type AttendanceStatus =
  | "PRESENT"
  | "ABSENT"
  | "NOT_MARKED";

export interface AttendanceRecord {
  id: number;
  studentId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  markedBy: number | null;
}

export interface StudentAttendanceDto {
  studentId: number;
  status: AttendanceStatus;
}

export interface AttendanceRequest {
  attendanceDate: string;
  markedBy: number | null;
  records: StudentAttendanceDto[];
}

// =====================================
// COMMON RESPONSE HANDLER
// =====================================

async function handleResponse<T>(
  response: Response
): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      error?.message ||
      `Request failed with status ${response.status}`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// =====================================
// SAVE ATTENDANCE
// POST /api/attendance/save
// =====================================

export async function saveAttendanceApi(
  request: AttendanceRequest
): Promise<AttendanceRecord[]> {
  const response = await fetch(`${API_URL}/save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  return handleResponse<AttendanceRecord[]>(response);
}

// =====================================
// UPDATE ATTENDANCE
// PUT /api/attendance/update
// =====================================

export async function updateAttendanceApi(
  request: AttendanceRequest
): Promise<AttendanceRecord[]> {
  const response = await fetch(`${API_URL}/update`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  return handleResponse<AttendanceRecord[]>(response);
}

// =====================================
// GET ATTENDANCE BY DATE
// GET /api/attendance/date
// =====================================

export async function getAttendanceByDate(
  date: string
): Promise<AttendanceRecord[]> {
  const response = await fetch(
    `${API_URL}/date?date=${encodeURIComponent(date)}`
  );

  return handleResponse<AttendanceRecord[]>(response);
}

// =====================================
// GET STUDENT ATTENDANCE HISTORY
// GET /api/attendance/student/{studentId}
// =====================================

export async function getStudentAttendanceHistory(
  studentId: number
): Promise<AttendanceRecord[]> {
  if (!studentId || studentId <= 0) {
    throw new Error("Valid student ID is required");
  }

  const response = await fetch(
    `${API_URL}/student/${studentId}`
  );

  return handleResponse<AttendanceRecord[]>(response);
}

// =====================================
// GET STUDENT ATTENDANCE BY DATE RANGE
// =====================================

export async function getStudentAttendanceRange(
  studentId: number,
  startDate: string,
  endDate: string
): Promise<AttendanceRecord[]> {
  if (!studentId || studentId <= 0) {
    throw new Error("Valid student ID is required");
  }

  if (startDate > endDate) {
    throw new Error("Start date cannot be after end date");
  }

  const params = new URLSearchParams({
    startDate,
    endDate,
  });

  const response = await fetch(
    `${API_URL}/student/${studentId}/range?${params.toString()}`
  );

  return handleResponse<AttendanceRecord[]>(response);
}

// =====================================
// GET STUDENT ATTENDANCE PERCENTAGE
// =====================================

export async function getStudentAttendancePercentage(
  studentId: number
): Promise<number> {
  if (!studentId || studentId <= 0) {
    throw new Error("Valid student ID is required");
  }

  const response = await fetch(
    `${API_URL}/student/${studentId}/percentage`
  );

  return handleResponse<number>(response);
}
