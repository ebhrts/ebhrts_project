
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
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorMessage = await response.text();
    throw new Error(
      errorMessage || `Request failed: ${response.status}`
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
