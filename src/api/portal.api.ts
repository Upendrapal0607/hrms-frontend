import { ApiEnvelope } from '@/types/auth';
import { apiClient } from './client';

export interface HealthData {
  status: string;
  service: string;
  version: string;
  environment: string;
  database: { type: string; status: string };
  aiEnabled: boolean;
  timestamp: string;
}

export interface AdminSummaryData {
  portal: 'admin';
  viewerRole: string;
  restrictedFinanceView: boolean;
  capabilities: {
    canOnboard: boolean;
    canApproveLeave: boolean;
    canAccessSettings: boolean;
    canAccessAuditLog: boolean;
    canManagePayroll: boolean;
    canManageExpenses: boolean;
    canManageExits: boolean;
  };
  metrics: {
    totalAccounts: number;
    presentToday: number;
    workingNow: number;
    onLeave: number | null;
  };
  phaseStatus: string;
}

export interface EmployeeSummaryData {
  portal: 'employee';
  viewer: {
    fullName: string;
    employeeCode: string | null;
    loginRole: string;
    isManager: boolean;
    isHiringManager: boolean;
  };
  shiftPolicy: {
    shiftStart: string;
    shiftEnd: string;
    graceMinutes: number;
    timezone: string;
  };
  phaseStatus: string;
}

export const portalApi = {
  async getHealth(): Promise<HealthData> {
    const res = await apiClient.get<ApiEnvelope<HealthData>>('/health');
    return res.data.data;
  },

  async getAdminSummary(): Promise<AdminSummaryData> {
    const res = await apiClient.get<ApiEnvelope<AdminSummaryData>>('/portal/admin-summary');
    return res.data.data;
  },

  async getEmployeeSummary(): Promise<EmployeeSummaryData> {
    const res = await apiClient.get<ApiEnvelope<EmployeeSummaryData>>('/portal/employee-summary');
    return res.data.data;
  },

  async getTeamSummary(): Promise<{ manager: string; employeeCode: string | null; message: string }> {
    const res = await apiClient.get<
      ApiEnvelope<{ manager: string; employeeCode: string | null; message: string }>
    >('/portal/team-summary');
    return res.data.data;
  },
};
