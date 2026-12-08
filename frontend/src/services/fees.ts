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
  term1LastPaymentDate?: string | null;
  term2LastPaymentDate?: string | null;
  term3LastPaymentDate?: string | null;
  term4LastPaymentDate?: string | null;
  lastPaymentDate?: string | null;
  term1LastPaymentDateTime?: string | null;
  term2LastPaymentDateTime?: string | null;
  term3LastPaymentDateTime?: string | null;
  term4LastPaymentDateTime?: string | null;
  lastPaymentDateTime?: string | null;
  term1Payments?: PaymentResponse[];
  term2Payments?: PaymentResponse[];
  term3Payments?: PaymentResponse[];
  term4Payments?: PaymentResponse[];
  eventName?: string | null;
}

export interface StudentLastPaymentDateResponse {
  studentId: number;
  lastPaymentDate: string | null;
  lastPaymentDateTime?: string | null;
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
  status?: string;
  transactionId?: string | null;
  paidAt?: string | null;
  recordedBy?: string | null;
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
  eventName?: string | null;
  gender?: string | null;
}

export type TuitionSortOption =
  | "FEE_ASC"
  | "FEE_DESC"
  | "NAME_ASC"
  | "NAME_DESC"
  | "ID_ASC"
  | "ID_DESC";

export type TuitionGenderSelection = "ALL" | "BOYS" | "GIRLS";

export interface TeacherStudentFeePageParams {
  query?: string;
  classFilter?: string;
  term?: number;
  status?: string;
  gender?: TuitionGenderSelection;
  sortBy?: TuitionSortOption;
  academicYear?: string;
  page?: number;
  size?: number;
}

export interface TeacherStudentFeePageResponse {
  records: TeacherStudentFeeRecord[];
  totalRecords: number;
  page: number;
  pageSize: number;
  totalPages: number;
  assignedClass: string | null;
  assignedClassDisplay: string;
}

export interface TeacherStudentSearchParams {
  query?: string;
  studentId?: string;
  admissionId?: string;
  idCardNumber?: string;
  academicYear?: string;
}

export interface ClassStudentCount {
  classKey: string;
  className: string;
  section: string | null;
  displayLabel: string;
  totalStudents: number;
}

export interface FeeClassCountsResponse {
  assignedClass: string | null;
  assignedClassDisplay: string;
  academicYear: string | null;
  totalStudents: number;
  classCounts: ClassStudentCount[];
  availableAcademicYears: string[];
}

export interface TeacherUpdateFeeRequest {
  query?: string;
  studentId?: string;
  admissionId?: string;
  idCardNumber?: string;
  tuitionFee?: number;
  totalFee?: number;
  transportFee?: number;
  amountPaid: number;
  addToPaid?: boolean;
  paymentRequestId?: string;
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

  if (params.academicYear?.trim() && params.academicYear.trim() !== "All") {
    query.set("academicYear", params.academicYear.trim());
  }

  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

// Fetch dynamic database student counts by class (scoped to logged-in class teacher on backend).
export const getTeacherFeeClassCounts = (academicYear?: string) => {
  const query = new URLSearchParams();
  if (academicYear?.trim() && academicYear.trim() !== "All") {
    query.set("academicYear", academicYear.trim());
  }
  const qs = query.toString();
  return apiRequest<FeeClassCountsResponse>(
    `/teacher/class-counts${qs ? `?${qs}` : ""}`
  );
};

// Search teacher fee records using Student ID, Admission ID,
// ID Card Number, or a general search query.
export const getTeacherStudentFees = (
  params?: TeacherStudentSearchParams
) =>
  apiRequest<TeacherStudentFeeRecord[]>(
    `/teacher/students${buildTeacherSearchQuery(params)}`
  );

// Fetch paginated teacher fee records (5 students per page) with search, class/status/gender filters, and sorting.
export const getTeacherStudentFeePage = (
  params?: TeacherStudentFeePageParams
) => {
  const query = new URLSearchParams();
  if (params?.query?.trim()) {
    query.set("query", params.query.trim());
  }
  if (params?.classFilter?.trim() && params.classFilter !== "All Classes") {
    query.set("classFilter", params.classFilter.trim());
  }
  if (params?.term !== undefined) {
    query.set("term", String(params.term));
  }
  if (params?.status?.trim() && params.status !== "All Statuses") {
    query.set("status", params.status.trim());
  }
  if (params?.gender) {
    query.set("gender", params.gender);
  }
  if (params?.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params?.academicYear?.trim() && params.academicYear.trim() !== "All") {
    query.set("academicYear", params.academicYear.trim());
  }
  query.set("page", String(params?.page ?? 1));
  query.set("size", String(params?.size ?? 5));

  return apiRequest<TeacherStudentFeePageResponse>(
    `/teacher/students/page?${query.toString()}`
  );
};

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

// ===============================
// ADDITIONAL FEES APIs
// ===============================

export const ADDITIONAL_FEE_CATEGORIES = [
  "Sports Fee",
  "Computer Fee",
  "Event Fee",
  "Examination Fee",
  "Laboratory Fee",
  "Other Fee",
] as const;

export type AdditionalFeeCategory = (typeof ADDITIONAL_FEE_CATEGORIES)[number];
export type AdditionalFeeStatus = "Fully Paid" | "Not Paid";

export interface AdditionalFeeRecord {
  id: number;
  studentId: number | null;
  admissionId: number | null;
  idCardNumber: string | null;
  studentName: string;
  className: string;
  feeCategory: AdditionalFeeCategory | string;
  feeName: string;
  eventName?: string;
  totalFee: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: AdditionalFeeStatus;
  dueDate: string | null;
  updatedAt: string;
}

export interface AdditionalFeePaymentRecord {
  id: number;
  additionalFeeId: number;
  amount: number;
  paymentDate: string;
  paymentMode: string;
  transactionReference: string;
  recordedBy: string | null;
}

export interface AdditionalFeeSummary {
  totalStudents: number;
  fullyPaidStudents: number;
  pendingStudents?: number;
  notPaidStudents: number;
}

export interface AdditionalFeePageResponse {
  records: AdditionalFeeRecord[];
  summary: AdditionalFeeSummary;
  totalRecords: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdditionalFeeStudentSearchResult {
  studentId: number | null;
  admissionId: number | null;
  idCardNumber: string | null;
  studentName: string;
  className: string;
  existingFees: AdditionalFeeRecord[];
}

export interface AdditionalFeeUpdateRequest {
  query?: string;
  studentId?: string;
  admissionId?: string;
  idCardNumber?: string;
  feeCategory: string;
  feeName?: string;
  eventName: string;
  amount: number;
  paymentMode?: string;
}

export interface AdditionalFeeUpdateResponse {
  fee: AdditionalFeeRecord;
  payment: AdditionalFeePaymentRecord;
}

export interface AdditionalFeeDetailsResponse {
  fee: AdditionalFeeRecord;
  payments: AdditionalFeePaymentRecord[];
}

export interface AdditionalFeeQueryParams {
  query?: string;
  feeCategory?: string;
  paymentStatus?: string;
  page?: number;
  size?: number;
}

export const searchStudentForAdditionalFees = (query: string) => {
  const qs = new URLSearchParams({ query: query.trim() }).toString();
  return apiRequest<AdditionalFeeStudentSearchResult>(
    `/teacher/additional/student/search?${qs}`
  );
};

export const updateAdditionalFee = (data: AdditionalFeeUpdateRequest) =>
  apiRequest<AdditionalFeeUpdateResponse>("/teacher/additional/update", {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const getAdditionalFees = (params?: AdditionalFeeQueryParams) => {
  const query = new URLSearchParams();
  if (params?.query?.trim()) {
    query.set("query", params.query.trim());
  }
  if (params?.feeCategory && params.feeCategory !== "All Categories") {
    query.set("feeCategory", params.feeCategory);
  }
  if (params?.paymentStatus && params.paymentStatus !== "All") {
    query.set("paymentStatus", params.paymentStatus);
  }
  if (params?.page != null) {
    query.set("page", String(params.page));
  }
  if (params?.size != null) {
    query.set("size", String(params.size));
  }
  const qs = query.toString();
  return apiRequest<AdditionalFeePageResponse>(
    `/teacher/additional${qs ? `?${qs}` : ""}`
  );
};

export const getAdditionalFeeDetails = (additionalFeeId: number) =>
  apiRequest<AdditionalFeeDetailsResponse>(
    `/teacher/additional/${additionalFeeId}`
  );

export const getAdditionalFeePaymentHistory = (additionalFeeId: number) =>
  apiRequest<AdditionalFeePaymentRecord[]>(
    `/teacher/additional/${additionalFeeId}/payments`
  );

// ===============================
// LAST PAYMENT DATE HELPER & API
// ===============================

export const getMyLastPaymentDate = () =>
  apiRequest<StudentLastPaymentDateResponse>("/student/me/payment-dates");

export function formatDateDDMMYYYY(isoDate?: string | null): string {
  if (!isoDate) {
    return "-";
  }
  const trimmed = isoDate.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}-${month}-${year}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const yyyy = parsed.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatDateTimeDDMMYYYY(
  isoDateTime?: string | null,
  fallbackIsoDate?: string | null
): string {
  if (!isoDateTime) {
    return formatDateDDMMYYYY(fallbackIsoDate);
  }
  const trimmed = isoDateTime.trim();
  const localMatch =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(
      trimmed
    );
  if (localMatch) {
    const [, year, month, day, hourRaw, minute] = localMatch;
    const hour24 = Number(hourRaw);
    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = String(hour24 % 12 === 0 ? 12 : hour24 % 12).padStart(
      2,
      "0"
    );
    return `${day}-${month}-${year}, ${hour12}:${minute} ${period}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return formatDateDDMMYYYY(fallbackIsoDate);
  }
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(parsed);
  const pick = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";
  const day = pick("day");
  const month = pick("month");
  const year = pick("year");
  const hour = pick("hour").padStart(2, "0");
  const minute = pick("minute").padStart(2, "0");
  const dayPeriod = pick("dayPeriod").toUpperCase();
  if (!day || !month || !year || !hour || !minute) {
    return formatDateDDMMYYYY(fallbackIsoDate);
  }
  return `${day}-${month}-${year}, ${hour}:${minute} ${dayPeriod}`.trim();
}

export function formatPaymentMethodLabel(rawMethod?: string | null): "CASH" | "ONLINE" {
  const normalized = (rawMethod || "").trim().toUpperCase();
  if (normalized === "CASH" || normalized === "RECORDED") {
    return "CASH";
  }
  return "ONLINE";
}

// ===============================
// FEE CONCERNS APIs
// ===============================

export const FEE_CONCERN_CATEGORIES = [
  "Fee Amount Issue",
  "Payment Not Updated",
  "Payment Receipt Issue",
  "Transport Fee Issue",
  "Additional Fee Issue",
  "Other",
] as const;

export const FEE_CONCERN_STATUSES = [
  "Pending",
  "Under Review",
  "Resolved",
  "Rejected",
] as const;

export type FeeConcernCategory = (typeof FEE_CONCERN_CATEGORIES)[number];
export type FeeConcernStatus = (typeof FEE_CONCERN_STATUSES)[number];

export interface FeeConcernRecord {
  id: number;
  studentId: number;
  idCardNumber: string | null;
  studentName: string;
  className: string;
  concernCategory: FeeConcernCategory | string;
  concernMessage: string;
  submittedDate: string;
  status: FeeConcernStatus | string;
  teacherResponse: string | null;
  respondedBy: string | null;
  respondedAt: string | null;
  updatedAt: string;
}

export interface FeeConcernSummary {
  totalConcerns: number;
  pendingConcerns: number;
  resolvedConcerns: number;
}

export interface TeacherFeeConcernsResponse {
  summary: FeeConcernSummary;
  concerns: FeeConcernRecord[];
}

export interface CreateFeeConcernPayload {
  concernCategory: string;
  concernMessage: string;
}

export interface UpdateFeeConcernPayload {
  status?: string;
  teacherResponse?: string;
}

export const submitStudentFeeConcern = (data: CreateFeeConcernPayload) =>
  apiRequest<FeeConcernRecord>("/student/concerns", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const getStudentFeeConcerns = () =>
  apiRequest<FeeConcernRecord[]>("/student/concerns");

export const getTeacherFeeConcerns = () =>
  apiRequest<TeacherFeeConcernsResponse>("/teacher/concerns");

export const updateTeacherFeeConcern = (
  concernId: number,
  data: UpdateFeeConcernPayload
) =>
  apiRequest<FeeConcernRecord>(`/teacher/concerns/${concernId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
