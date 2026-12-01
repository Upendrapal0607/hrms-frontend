export type LoginRole = 'SYSTEM_ADMIN' | 'OWNER' | 'HR' | 'FINANCE' | 'EMPLOYEE';

export const ADMIN_ROLES: readonly LoginRole[] = [
  'SYSTEM_ADMIN',
  'OWNER',
  'HR',
  'FINANCE',
];

export interface AuthUser {
  id: string;
  email: string;
  employeeCode: string | null;
  fullName: string;
  department: string | null;
  designation: string | null;
  loginRole: LoginRole;
  isManager: boolean;
  isHiringManager: boolean;
  hasEmployeeProfile: boolean;
  defaultRoute: string;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiErrorEnvelope {
  statusCode: number;
  error: string;
  message: string;
  code: string;
  details?: unknown;
}
