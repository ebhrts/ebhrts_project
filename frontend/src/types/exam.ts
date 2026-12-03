// ===============================
// EXAM TYPES
// ===============================

export type ExamStatus = "UPCOMING" | "ONGOING" | "COMPLETED";

export interface Exam {
    id: number;
    name: string;
    className: string;
    section: string;
    subject: string;
    examDate: string;
    totalMarks: number;
    duration: number;
    status: ExamStatus;
}

// ===============================
// EXAM MARKS TYPES
// ===============================

export interface ExamMark {
    id: number;
    examId: number;
    studentId: number;
    subjectId: number;
    marksObtained: number;
    totalMarks: number;
    percentage: number | null;
    grade: string | null;
    remarks: string | null;
}

// ===============================
// RESULTS TYPES
// ===============================

export type ResultStatus =
    | "PASS"
    | "FAIL"
    | "ABSENT";

export interface StudentResult {
    id: number;
    examId: number;
    studentId: number;
    totalMarksObtained: number;
    totalMaxMarks: number;
    percentage: number;
    overallGrade: string | null;
    resultStatus: ResultStatus;
    rank: number | null;
    remarks: string | null;
}