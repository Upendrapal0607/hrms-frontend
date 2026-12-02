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
    activeEmployeesCount: number;
    presentToday: number;
    workingNow: number;
    onLeave: number | null;
    pendingLeaveRequests: number | null;
    pendingCorrections: number | null;
    pendingExpenseClaims: number;
    pendingAssetRequests: number | null;
    pendingLetterRequests: number | null;
    openJobs: number | null;
    activeCandidates: number | null;
  };
  latestPayrollRun: {
    _id: string;
    periodLabel: string;
    currency: string;
    status: string;
    totalNetPay: number;
  } | null;
  departmentBreakdown: { department: string; count: number }[];
  recentAuditLogs: { _id: string; action: string; summary: string; actorLabel: string; occurredAt: string }[];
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
  todayAttendance: {
    status: string;
    clockIn: string | null;
    clockOut: string | null;
    workedMinutes: number;
  } | null;
  leaveBalances: { _id: string; leaveTypeName: string; remainingDays: number; usedDays: number }[];
  pendingLeaveCount: number;
  pendingAckDocsCount: number;
  latestPayslip: { periodLabel: string; currency: string; netPay: number } | null;
  activeGoalsCount: number;
  assignedAssetsCount: number;
  recentPraise: { _id: string; authorName: string; recipientName: string; badge: string | null; message: string }[];
}

export interface TeamSummaryData {
  manager: string;
  employeeCode: string | null;
  directReports: Array<{
    _id: string;
    employeeCode: string;
    fullName: string;
    department: string;
    designation: string;
    workEmail: string;
    todayAttendance: { status: string; clockIn: string | null } | null;
  }>;
  pendingLeaveRequests: Array<{
    _id: string;
    employeeName: string;
    leaveTypeName: string;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
  }>;
  pendingExpenseClaims: Array<{
    _id: string;
    claimNumber: string;
    employeeName: string;
    title: string;
    currency: string;
    totalAmount: number;
  }>;
  teamGoals: Array<{ _id: string; employeeName: string; title: string; progressPercent: number; status: string }>;
  teamOneOnOnes: Array<{ _id: string; employeeName: string; meetingDate: string; agenda: string }>;
  teamReviews: Array<{ _id: string; employeeName: string; cycleName: string; stage: string; selfRating: number | null }>;
}

export interface GlobalSearchResult {
  employees: { _id: string; employeeCode: string; fullName: string; department: string; designation: string }[];
  documents: { _id: string; title: string; category: string }[];
  jobs: { _id: string; jobCode: string; title: string; department: string }[];
  assets: { _id: string; assetTag: string; name: string; status: string }[];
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

  async getTeamSummary(): Promise<TeamSummaryData> {
    const res = await apiClient.get<ApiEnvelope<TeamSummaryData>>('/portal/team-summary');
    return res.data.data;
  },

  async globalSearch(q: string): Promise<GlobalSearchResult> {
    const res = await apiClient.get<ApiEnvelope<GlobalSearchResult>>('/portal/search', { params: { q } });
    return res.data.data;
  },
};
