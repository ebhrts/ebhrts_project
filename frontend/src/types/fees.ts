export interface Student {
    id: string;
    name: string;
    className: string;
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