import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
}

function getTokenInvalidReason(token: string | null): string | null {
  if (!token) return 'missing token in localStorage';
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return `invalid JWT parts (${parts.length})`;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(json);
    if (typeof payload.exp !== 'number') return `non-numeric exp (${typeof payload.exp})`;
    const expMs = payload.exp < 1e12 ? payload.exp * 1000 : payload.exp;
    if (expMs <= Date.now()) {
      return `expired token (expMs=${expMs}, now=${Date.now()})`;
    }
    return null;
  } catch (err) {
    return `decode error: ${err instanceof Error ? err.message : String(err)}`;
  }
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const token = localStorage.getItem('token');
  const rawRole = (localStorage.getItem('userRole') || '').toUpperCase();
  const userRole = rawRole.replace(/^ROLE_/, '') as Role;

  const invalidReason = getTokenInvalidReason(token);
  if (invalidReason) {
    console.warn(`[ProtectedRoute] Redirecting to /login: ${invalidReason} (rawRole=${rawRole})`);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    if (userRole === 'ADMIN') return <Navigate to="/admin" replace />;
    if (userRole === 'TEACHER') return <Navigate to="/teacher" replace />;
    if (userRole === 'STUDENT') return <Navigate to="/student" replace />;
    console.warn('[ProtectedRoute] Redirecting to /login: unrecognized role', {
      rawRole,
      userRole,
    });
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
