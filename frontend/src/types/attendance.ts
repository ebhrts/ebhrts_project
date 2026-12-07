/* =========================================
   STUDENT PORTAL ATTENDANCE TYPES
========================================= */

export type StudentAttendanceStatus = "Present" | "Absent";

export type AttendanceRecord = {
  date: string;
  day: string;
  status: StudentAttendanceStatus;
};

export type AttendanceSummary = {
  workingDays: number;
  presentDays: number;
  absentDays: number;
  percentage: number;
};

export type StudentInfo = {
  studentId: string;
  name: string;
  className: string;
};

export type StudentAttendanceResponse = {
  student: StudentInfo;
  summary: AttendanceSummary;
  records: AttendanceRecord[];
};

export type AttendanceData = StudentAttendanceResponse;

/* =========================================
   ATTENDANCE ENUM TYPES
========================================= */

// Attendance status of a student
export type AttendanceStatus =
  | "NOT_MARKED"
  | "PRESENT"
  | "ABSENT";

// Attendance filter options
export type AttendanceFilter =
  | "ALL"
  | "PRESENT"
  | "ABSENT";

// Allowed school classes
export type SchoolClass = 6 | 7 | 8 | 9 | 10;

/* =========================================
   STUDENT ATTENDANCE
========================================= */

// Individual student attendance record
export interface Attendance {
  id: number;
  studentId: number;
  studentName: string;
  rollNo: string;
  className: string;
  attendanceDate: string;
  status: AttendanceStatus;
  attendancePercentage: number;
  totalWorkingDays?: number;
  presentDays?: number;
}

/* =========================================
   MARK ATTENDANCE REQUEST
========================================= */

// Request sent when teacher saves attendance
export interface AttendanceRequest {
  attendanceDate: string;
  className: SchoolClass;
  records: AttendanceRecordRequest[];
}

// Individual student's attendance to save
export interface AttendanceRecordRequest {
  studentId: number;
  status: "PRESENT" | "ABSENT";
}

/* =========================================
   ATTENDANCE RESPONSE
========================================= */

// Response after saving attendance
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

// Attendance information displayed on student dashboard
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

// Monthly attendance report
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

// Individual student's monthly attendance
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

// Filters used in teacher attendance page
export interface AttendanceFilters {
  attendanceDate: string;
  className: SchoolClass | "";
  status: AttendanceFilter;
}

// Filters used in monthly attendance report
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
