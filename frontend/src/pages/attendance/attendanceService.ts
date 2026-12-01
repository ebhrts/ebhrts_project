
export type AttendanceStatus = "Present" | "Absent";

export type AttendanceRecord = {
  date: string;
  day: string;
  status: AttendanceStatus;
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

// This is the structure our future Spring Boot API must return.
export type AttendanceData = {
  student: StudentInfo;
  summary: AttendanceSummary;
  records: AttendanceRecord[];
};

// Temporary mock data provider.
// Later, we will replace this function with the Spring Boot API.
const mockAttendanceData: Record<string, AttendanceData> = {
  "2026-11": {
    student: {
      studentId: "STU001",
      name: "Student Name",
      className: "Class 10",
    },
    summary: {
      workingDays: 25,
      presentDays: 23,
      absentDays: 2,
      percentage: 92,
    },
    records: [
      { date: "28 November 2026", day: "Saturday", status: "Present" },
      { date: "27 November 2026", day: "Friday", status: "Present" },
      { date: "26 November 2026", day: "Thursday", status: "Absent" },
      { date: "25 November 2026", day: "Wednesday", status: "Present" },
      { date: "24 November 2026", day: "Tuesday", status: "Present" },
      { date: "23 November 2026", day: "Monday", status: "Present" },
      { date: "20 November 2026", day: "Friday", status: "Present" },
      { date: "19 November 2026", day: "Thursday", status: "Absent" },
    ],
  },

  "2026-10": {
    student: {
      studentId: "STU001",
      name: "Student Name",
      className: "Class 10",
    },
    summary: {
      workingDays: 24,
      presentDays: 22,
      absentDays: 2,
      percentage: 92,
    },
    records: [
      { date: "30 October 2026", day: "Friday", status: "Present" },
      { date: "29 October 2026", day: "Thursday", status: "Present" },
      { date: "28 October 2026", day: "Wednesday", status: "Present" },
      { date: "27 October 2026", day: "Tuesday", status: "Absent" },
      { date: "26 October 2026", day: "Monday", status: "Present" },
      { date: "23 October 2026", day: "Friday", status: "Present" },
      { date: "22 October 2026", day: "Thursday", status: "Absent" },
      { date: "21 October 2026", day: "Wednesday", status: "Present" },
    ],
  },

  "2026-09": {
    student: {
      studentId: "STU001",
      name: "Student Name",
      className: "Class 10",
    },
    summary: {
      workingDays: 22,
      presentDays: 20,
      absentDays: 2,
      percentage: 91,
    },
    records: [
      { date: "30 September 2026", day: "Wednesday", status: "Present" },
      { date: "29 September 2026", day: "Tuesday", status: "Present" },
      { date: "28 September 2026", day: "Monday", status: "Absent" },
      { date: "25 September 2026", day: "Friday", status: "Present" },
      { date: "24 September 2026", day: "Thursday", status: "Present" },
      { date: "23 September 2026", day: "Wednesday", status: "Absent" },
      { date: "22 September 2026", day: "Tuesday", status: "Present" },
      { date: "21 September 2026", day: "Monday", status: "Present" },
    ],
  },
};

// Temporary service implementation
export async function getStudentAttendance(
  month: string
): Promise<AttendanceData> {
  await new Promise((resolve) => setTimeout(resolve, 200));

  return (
    mockAttendanceData[month] ?? {
      student: {
        studentId: "STU001",
        name: "Student Name",
        className: "Class 10",
      },
      summary: {
        workingDays: 0,
        presentDays: 0,
        absentDays: 0,
        percentage: 0,
      },
      records: [],
    }
  );
}
