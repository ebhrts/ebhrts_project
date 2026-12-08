export interface Student {
    id: string;
    studentId?: number | null;
    admissionId?: number | null;
    admissionNumber?: string;
    idCardNumber?: string;
    feeId?: number | null;
    academicYear?: string;
    tuitionFee?: number;
    transportFee?: number;
    totalPaid?: number;
    pendingAmount?: number;
    name: string;
    className: string;
    gender?: string | null;
    eventName?: string;
    totalFee: number;
    termPayments: number[];
}

export interface Payment {
    id: number;
    amount: number;
    date: string;
    method: string;
}

export interface Term {
    term: number;
    amount: number;
    paid: number;
    payments: Payment[];
}

export interface StudentInfo {
    name: string;
    studentId: string;
    className: string;
}

export interface StudentFeeDetails {
    student: StudentInfo;
    tuitionFee: number;
    transportFee: number;
    terms: Term[];
}