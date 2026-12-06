import { getAuthHeaders } from "./authService";

const API_URL = "http://localhost:8080/api/fees";

// ===============================
// TYPES
// ===============================

export interface StudentFee {
  id: number;
  studentId: number;
  academicYear: string;
  tuitionFee: number;
  transportFee: number;
  totalFee: number;
  term1Paid?: number;
  term2Paid?: number;
  term3Paid?: number;
  term4Paid?: number;
  totalPaid: number;
  pendingAmount: number;
}

export interface CreateFeeRequest {
  studentId: number;
  academicYear: string;
  tuitionFee: number;
  transportFee: number;
}

export interface UpdateFeeRequest {
  tuitionFee: number;
  transportFee: number;
}

export interface PaymentRequest {
  termNumber: number;
  amount: number;
  paymentMethod: string;
}

export interface PaymentResponse {
  id: number;
  feeId: number;
  termNumber: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
}

// ===============================
// COMMON API FUNCTION
// ===============================

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsedMessage = errorText;

    try {
      const parsed = JSON.parse(errorText);
      const detail =
        (typeof parsed?.message === "string" && parsed.message) ||
        (typeof parsed?.detail === "string" && parsed.detail) ||
        (typeof parsed?.error === "string" && parsed.error);

      if (detail) {
        parsedMessage = detail;
      }
    } catch {
      // Keep raw response text when body is not JSON
    }

    throw new Error(
      parsedMessage || `Request failed: ${response.status}`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// ===============================
// FEE APIs
// ===============================

// 1. Create Fee
export const createFee = (data: CreateFeeRequest) =>
  apiRequest<StudentFee>("", {
    method: "POST",
    body: JSON.stringify(data),
  });

// 2. Get All Fees
export const getAllFees = () =>
  apiRequest<StudentFee[]>("");

// 3. Get Fee By ID
export const getFeeById = (id: number) =>
  apiRequest<StudentFee>(`/${id}`);

// 4. Get Student Fees
export const getStudentFees = (studentId: number) =>
  apiRequest<StudentFee[]>(`/student/${studentId}`);

// 5. Update Fee
export const updateFee = (
  id: number,
  data: UpdateFeeRequest
) =>
  apiRequest<StudentFee>(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

// 6. Add Payment
export const addPayment = (
  feeId: number,
  data: PaymentRequest
) =>
  apiRequest<PaymentResponse>(`/${feeId}/payments`, {
    method: "POST",
    body: JSON.stringify(data),
  });

// 7. Get Payment History
export const getPaymentHistory = (feeId: number) =>
  apiRequest<PaymentResponse[]>(`/${feeId}/payments`);

// 8. Get Pending Fees
export const getPendingFees = () =>
  apiRequest<StudentFee[]>("/pending");

// ===============================
// TEACHER FEE MANAGEMENT APIs
// ===============================

export interface TeacherStudentFeeRecord {
  studentId: number | null;
  admissionId: number | null;
  admissionNumber: string | null;
  idCardNumber: string | null;
  studentName: string;
  className: string;
  feeId: number | null;
  academicYear: string | null;
  tuitionFee: number;
  transportFee: number;
  totalFee: number;
  term1Paid: number;
  term2Paid: number;
  term3Paid: number;
  term4Paid: number;
  totalPaid: number;
  pendingAmount: number;
}

export interface TeacherStudentSearchParams {
  query?: string;
  studentId?: string;
  admissionId?: string;
  idCardNumber?: string;
}

export interface TeacherUpdateFeeRequest {
  query?: string;
  studentId?: string;
  admissionId?: string;
  idCardNumber?: string;
  totalFee?: number;
  amountPaid: number;
  addToPaid?: boolean;
}

function buildTeacherSearchQuery(
  params?: TeacherStudentSearchParams
): string {
  if (!params) {
    return "";
  }

  const query = new URLSearchParams();

  if (params.query?.trim()) {
    query.set("query", params.query.trim());
  }

  if (params.studentId?.trim()) {
    query.set("studentId", params.studentId.trim());
  }

  if (params.admissionId?.trim()) {
    query.set("admissionId", params.admissionId.trim());
  }

  if (params.idCardNumber?.trim()) {
    query.set("idCardNumber", params.idCardNumber.trim());
  }

  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

// Search teacher fee records using Student ID, Admission ID,
// ID Card Number, or a general search query.
export const getTeacherStudentFees = (
  params?: TeacherStudentSearchParams
) =>
  apiRequest<TeacherStudentFeeRecord[]>(
    `/teacher/students${buildTeacherSearchQuery(params)}`
  );

// Update a student's fee details.
export const updateTeacherStudentFee = (
  data: TeacherUpdateFeeRequest
) =>
  apiRequest<TeacherStudentFeeRecord>("/teacher/update", {
    method: "PUT",
    body: JSON.stringify(data),
  });

export interface CurrentStudentProfile {
  id: number;
  firstName?: string;
  lastName?: string;
  idNumber?: string;
  studentClass?: string;
}

export async function getCurrentStudentForFees(): Promise<CurrentStudentProfile | null> {
  const response = await fetch("http://localhost:8080/api/students/me", {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;
  return response.json();
}