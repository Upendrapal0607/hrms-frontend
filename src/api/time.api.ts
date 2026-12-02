import { apiClient } from './client';
import type { ApiEnvelope } from '../types/auth';

export interface HolidayRecord {
    _id: string;
    name: string;
    holidayDate: string;
    type: 'NATIONAL' | 'REGIONAL' | 'OPTIONAL';
    isPublished: boolean;
}

export interface AttendanceRecord {
    _id: string;
    employeeId: string;
    employeeCode?: string;
    employeeName?: string;
    department?: string;
    attendanceDate: string;
    status: 'PRESENT' | 'HALF_DAY' | 'ABSENT' | 'HOLIDAY' | 'ON_LEAVE' | 'LATE';
    clockIn: string | null;
    clockOut: string | null;
    workedMinutes: number;
    isCorrected?: boolean;
    correctionReason?: string | null;
}

export interface AttendanceCorrectionItem {
    _id: string;
    employeeId: string;
    employeeCode?: string;
    employeeName?: string;
    attendanceDate: string;
    issueType: 'CLOCK_IN' | 'CLOCK_OUT' | 'BOTH';
    requestedClockIn: string | null;
    requestedClockOut: string | null;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: string;
}

export interface MyAttendanceResponse {
    todayStr: string;
    todayRecord: AttendanceRecord | null;
    records: AttendanceRecord[];
    corrections: AttendanceCorrectionItem[];
    shiftPolicy: {
        shiftStart: string;
        shiftEnd: string;
        graceMinutes: number;
        timezone: string;
    };
}

export interface LeaveTypeItem {
    _id: string;
    code: string;
    name: string;
    isPaid: boolean;
    daysPerYear: number;
    isUnlimited: boolean;
    accrualType: 'YEARLY' | 'MONTHLY';
    prorateJoinersLeavers: boolean;
    carryForwardMaxDays: number | null;
    allowHalfDays: boolean;
    allowNegativeBalance: boolean;
    isArchived: boolean;
}

export interface LeaveBalanceItem {
    _id: string;
    employeeId: string;
    employeeCode?: string;
    employeeName?: string;
    leaveTypeId: string;
    leaveTypeName?: string;
    leaveType?: LeaveTypeItem;
    leaveYear: number;
    carriedIn: number;
    accrued: number;
    adjusted: number;
    taken: number;
    pending: number;
    available: number;
}

export interface LeaveRequestItem {
    _id: string;
    employeeId: string;
    employeeCode?: string;
    employeeName?: string;
    department?: string;
    leaveTypeId: string;
    leaveTypeName: string;
    leaveYear: number;
    startDate: string;
    endDate: string;
    durationType: 'FULL_DAY' | 'FIRST_HALF' | 'SECOND_HALF';
    totalDays: number;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
    createdAt: string;
}

export const holidaysApi = {
    list: async () => (await apiClient.get<ApiEnvelope<HolidayRecord[]>>('/holidays')).data.data,
    create: async (payload: Omit<HolidayRecord, '_id'>) =>
        (await apiClient.post<ApiEnvelope<HolidayRecord>>('/holidays', payload)).data.data,
    update: async (id: string, payload: Partial<Omit<HolidayRecord, '_id'>>) =>
        (await apiClient.patch<ApiEnvelope<HolidayRecord>>(`/holidays/${id}`, payload)).data.data,
    remove: async (id: string) =>
        (await apiClient.delete<ApiEnvelope<{ deleted: boolean }>>(`/holidays/${id}`)).data.data,
};

export const attendanceApi = {
    clockIn: async () => (await apiClient.post<ApiEnvelope<AttendanceRecord>>('/attendance/clock-in')).data.data,
    clockOut: async () => (await apiClient.post<ApiEnvelope<AttendanceRecord>>('/attendance/clock-out')).data.data,
    getMy: async (month?: string) =>
        (await apiClient.get<ApiEnvelope<MyAttendanceResponse>>('/attendance/my', { params: { month } })).data.data,
    requestCorrection: async (payload: {
        attendanceDate: string;
        issueType: 'CLOCK_IN' | 'CLOCK_OUT' | 'BOTH';
        requestedClockIn?: string | null;
        requestedClockOut?: string | null;
        reason: string;
    }) => (await apiClient.post<ApiEnvelope<AttendanceCorrectionItem>>('/attendance/corrections', payload)).data.data,
    listAdmin: async (params?: { employeeId?: string; search?: string; from?: string; to?: string }) =>
        (
            await apiClient.get<ApiEnvelope<{ records: AttendanceRecord[]; stillClockedIn: AttendanceRecord[] }>>(
                '/attendance',
                { params },
            )
        ).data.data.records,
    manualUpsert: async (payload: {
        employeeId: string;
        attendanceDate: string;
        clockInTime: string;
        clockOutTime?: string | null;
        reason: string;
    }) => (await apiClient.post<ApiEnvelope<AttendanceRecord>>('/attendance/manual', payload)).data.data,
    listCorrections: async () =>
        (await apiClient.get<ApiEnvelope<AttendanceCorrectionItem[]>>('/attendance/corrections')).data.data,
    decideCorrection: async (id: string, payload: { decision: 'APPROVED' | 'REJECTED' }) =>
        (await apiClient.post<ApiEnvelope<AttendanceCorrectionItem>>(`/attendance/corrections/${id}/decision`, payload)).data.data,
};

export const leaveApi = {
    listTypes: async (includeArchived = false) =>
        (await apiClient.get<ApiEnvelope<LeaveTypeItem[]>>('/leave/types', { params: { includeArchived } })).data.data,
    createType: async (payload: Partial<LeaveTypeItem>) =>
        (await apiClient.post<ApiEnvelope<LeaveTypeItem>>('/leave/types', payload)).data.data,
    updateType: async (id: string, payload: Partial<LeaveTypeItem>) =>
        (await apiClient.patch<ApiEnvelope<LeaveTypeItem>>(`/leave/types/${id}`, payload)).data.data,
    getMy: async (year = 2026) =>
        (
            await apiClient.get<
                ApiEnvelope<{
                    leaveYear: number;
                    balances: LeaveBalanceItem[];
                    requests: LeaveRequestItem[];
                }>
            >('/leave/my', { params: { year } })
        ).data.data,
    apply: async (payload: {
        leaveTypeId: string;
        startDate: string;
        endDate: string;
        durationType: 'FULL_DAY' | 'FIRST_HALF' | 'SECOND_HALF';
        reason: string;
    }) => (await apiClient.post<ApiEnvelope<LeaveRequestItem>>('/leave/my/requests', payload)).data.data,
    listAdminRequests: async (params?: { status?: string; leaveTypeId?: string; search?: string }) =>
        (await apiClient.get<ApiEnvelope<LeaveRequestItem[]>>('/leave/requests', { params })).data.data,
    decideRequest: async (id: string, decision: 'APPROVED' | 'REJECTED') =>
        (await apiClient.post<ApiEnvelope<LeaveRequestItem>>(`/leave/requests/${id}/decision`, { decision })).data.data,
    cancelRequest: async (id: string) =>
        (await apiClient.post<ApiEnvelope<LeaveRequestItem>>(`/leave/requests/${id}/cancel`)).data.data,
    listAdminBalances: async (year = 2026, leaveTypeId?: string) =>
        (await apiClient.get<ApiEnvelope<LeaveBalanceItem[]>>('/leave/balances', { params: { year, leaveTypeId } })).data.data,
    adjustBalance: async (payload: { employeeId: string; leaveTypeId: string; leaveYear: number; deltaDays: number; reason: string }) =>
        (await apiClient.post<ApiEnvelope<LeaveBalanceItem>>('/leave/balances/adjust', payload)).data.data,
    exportBalancesUrl: (year = 2026) => `/leave/balances/export?year=${year}`,
};
