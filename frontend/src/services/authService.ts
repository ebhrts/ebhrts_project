const API_BASE_URL = 'http://localhost:8080/api/auth';

export interface LoginPayload {
  username: string;
  password: string;
  role?: 'ADMIN' | 'TEACHER' | 'STUDENT';
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  username?: string;
  role?: string;
}

export async function loginUser(payload: LoginPayload): Promise<{ ok: boolean; data: AuthResponse }> {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data: AuthResponse = await response.json();
  return { ok: response.ok, data };
}
