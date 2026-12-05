import type { AttendanceData } from "../types/attendance";
import { getAuthHeaders } from "./authService";

const ATTENDANCE_API_URL = "http://localhost:8080/api/attendance/student";

export async function getStudentAttendance(
  month: string
): Promise<AttendanceData> {
  try {
    const response = await fetch(
      `${ATTENDANCE_API_URL}?month=${encodeURIComponent(month)}`,
      { headers: getAuthHeaders() }
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch attendance: ${response.statusText}`);
    }
    return await response.json();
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
