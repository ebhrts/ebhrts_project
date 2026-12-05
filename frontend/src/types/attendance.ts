
/* =========================================
   ATTENDANCE STATUS TYPES
========================================= */

export type AttendanceStatus =
  | "NOT_MARKED"
  | "PRESENT"
  | "ABSENT";

export type StudentAttendanceStatus = "Present" | "Absent";

export type AttendanceFilter =
  | "ALL"
  | "PRESENT"
  | "ABSENT";

export type SchoolClass = 6 | 7 | 8 | 9 | 10;

/* =========================================
   STUDENT ATTENDANCE RECORD
========================================= */

export interface Attendance {
  id: number;
  studentId: number;
  studentName: string;
  rollNo: string;
  className: SchoolClass;
  attendanceDate: string;
  status: AttendanceStatus;
  attendancePercentage: number;
}

/* =========================================
   BACKEND ATTENDANCE RECORD
========================================= */

export interface AttendanceRecord {
  id: number;
  studentId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  markedBy: number | null;
}

/* =========================================
   SAVE ATTENDANCE REQUEST
========================================= */

export interface AttendanceRecordRequest {
  studentId: number;
  status: "PRESENT" | "ABSENT";
}

export interface AttendanceRequest {
  attendanceDate: string;
  markedBy: number | null;
  records: AttendanceRecordRequest[];
}

/* =========================================
   STUDENT PORTAL ATTENDANCE
========================================= */

export interface StudentAttendanceCalendarRecord {
  date: string;
  day: string;
  status: StudentAttendanceStatus;
}

export interface AttendanceSummary {
  workingDays: number;
  presentDays: number;
  absentDays: number;
  percentage: number;
}

export interface StudentInfo {
  studentId: string;
  name: string;
  className: string;
}

export interface StudentAttendanceResponse {
  student: StudentInfo;
  summary: AttendanceSummary;
  records: StudentAttendanceCalendarRecord[];
}

export type AttendanceData = StudentAttendanceResponse;

/* =========================================
   ATTENDANCE RESPONSE
========================================= */

export interface AttendanceResponse {
  success: boolean;
  message: string;
  data: Attendance[];
}

/* =========================================
   DAILY ATTENDANCE SUMMARY
========================================= */

export interface DailyAttendanceSummary {
  attendanceDate: string;
  className: SchoolClass;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  notMarkedCount: number;
  attendancePercentage: number;
}

/* =========================================
   STUDENT ATTENDANCE DTO
========================================= */

export interface StudentAttendanceDto {
  studentId: number;
  studentName: string;
  rollNo: string;
  className: SchoolClass;
  totalSchoolDays: number;
  presentDays: number;
  absentDays: number;
  attendancePercentage: number;
}

/* =========================================
   MONTHLY ATTENDANCE
========================================= */

export interface MonthlyAttendanceReport {
  studentId?: number;
  className: SchoolClass;
  month: number;
  year: number;
  totalSchoolDays: number;
  presentDays: number;
  absentDays: number;
  averageAttendance: number;
  presentRecords: number;
  absentRecords: number;
}

/* =========================================
   MONTHLY STUDENT ATTENDANCE
========================================= */

export interface MonthlyStudentAttendance {
  month: number;
  year: number;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  attendancePercentage: number;
}

/* =========================================
   ATTENDANCE FILTERS
========================================= */

export interface AttendanceFilters {
  attendanceDate: string;
  className: SchoolClass | "";
  status: AttendanceFilter;
}

export interface MonthlyAttendanceFilters {
  month: number;
  year: number;
  className: SchoolClass | "";
}

/* =========================================
   LOW ATTENDANCE STUDENTS
========================================= */

export interface LowAttendanceStudent {
  studentId: number;
  studentName: string;
  rollNo: string;
  className: SchoolClass;
  attendancePercentage: number;
}
