import { getAuthHeaders } from "./authService";
import type { StudentHomeData, UpdateStudentProfilePayload } from "../types/student";

const STUDENT_API_BASE = "http://localhost:8080/api/students";

export async function getCurrentStudentProfile(): Promise<StudentHomeData> {
  const res = await fetch(`${STUDENT_API_BASE}/me`, {
    headers: getAuthHeaders(),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || `Failed to load student profile (${res.status})`);
  }

  return data as StudentHomeData;
}

export async function updateCurrentStudentProfile(
  payload: UpdateStudentProfilePayload
): Promise<StudentHomeData> {
  const sanitizedPayload: UpdateStudentProfilePayload = {
    firstName: payload.firstName,
    lastName: payload.lastName,
    phone: payload.phone,
    father: payload.father,
    mother: payload.mother,
    dob: payload.dob,
    gender: payload.gender,
    address: payload.address,
  };

  const res = await fetch(`${STUDENT_API_BASE}/me`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(sanitizedPayload),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || (data && data.success === false)) {
    throw new Error(data?.message || `Failed to update student profile (${res.status})`);
  }

  return data as StudentHomeData;
}
