import { apiClient } from './client';
import type { ApiEnvelope } from '../types/auth';

export interface JobOpeningItem {
    _id: string;
    jobCode: string;
    title: string;
    department: string;
    location: string;
    employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
    workMode: 'ONSITE' | 'HYBRID' | 'REMOTE';
    description: string;
    requirements: string;
    openingsCount: number;
    hiringManagerName: string | null;
    status: 'DRAFT' | 'OPEN' | 'PAUSED' | 'CLOSED';
    isPublic: boolean;
}

export interface CandidateItem {
    _id: string;
    jobId: string;
    jobTitle: string;
    fullName: string;
    email: string;
    phone: string;
    resumeFileId: string | null;
    resumeUrl: string | null;
    source: string;
    referredByName: string | null;
    stage: 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED';
    notes: string;
    offerSalaryCtc: number | null;
    interviews: { roundName: string; scheduledAt: string; interviewerName: string; rating: number | null; feedback: string }[];
    createdAt: string;
}

export interface GoalItem {
    _id: string;
    employeeId: string;
    employeeName: string;
    department: string;
    title: string;
    description: string;
    metricTarget: string;
    metricCurrent: string;
    progressPercent: number;
    dueDate: string;
    status: 'ON_TRACK' | 'AT_RISK' | 'COMPLETED' | 'CANCELLED';
    checkIns: { note: string; progressPercent: number; authorName: string; createdAt: string }[];
}

export interface OneOnOneItem {
    _id: string;
    managerName: string;
    employeeId: string;
    employeeName: string;
    meetingDate: string;
    agenda: string;
    notes: string;
}

export interface ReviewCycleItem {
    _id: string;
    name: string;
    periodLabel: string;
    status: 'DRAFT' | 'ACTIVE' | 'CALIBRATION' | 'RELEASED';
    selfReviewDeadline: string;
    managerReviewDeadline: string;
}

export interface PerformanceReviewItem {
    _id: string;
    cycleId: string;
    cycleName: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    selfSummary: string;
    selfRating: number | null;
    managerSummary: string;
    managerRating: number | null;
    calibratedRating: number | null;
    stage: 'SELF_PENDING' | 'PEER_PENDING' | 'MANAGER_PENDING' | 'CALIBRATION' | 'RELEASED';
    peerFeedbacks: { reviewerName: string; comment: string; rating: number; submittedAt: string }[];
}

export interface ExitCaseItem {
    _id: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    designation: string;
    resignationDate: string;
    lastWorkingDay: string;
    reason: string;
    exitType: string;
    status: 'SUBMITTED' | 'APPROVED' | 'CLEARANCE' | 'SETTLED' | 'WITHDRAWN';
    clearanceChecklist: { department: string; item: string; cleared: boolean; clearedBy: string | null }[];
    settlement: {
        unpaidSalaryDays: number;
        salaryAmount: number;
        leaveEncashmentDays: number;
        leaveEncashmentAmount: number;
        bonusOrReimbursement: number;
        noticeShortfallRecovery: number;
        assetRecovery: number;
        netSettlementAmount: number;
    } | null;
}

export const hiringApi = {
    listPublicOpenings: async () => (await apiClient.get<ApiEnvelope<JobOpeningItem[]>>('/careers/openings')).data.data,
    applyPublic: async (
        jobId: string,
        payload: { fullName: string; email: string; phone?: string; resumeUrl?: string; notes?: string },
    ) => (await apiClient.post<ApiEnvelope<CandidateItem>>(`/careers/openings/${jobId}/apply`, payload)).data.data,
    listOpenings: async () => (await apiClient.get<ApiEnvelope<JobOpeningItem[]>>('/hiring/openings')).data.data,
    createOpening: async (payload: Partial<JobOpeningItem>) =>
        (await apiClient.post<ApiEnvelope<JobOpeningItem>>('/hiring/openings', payload)).data.data,
    updateOpening: async (id: string, payload: Partial<JobOpeningItem>) =>
        (await apiClient.patch<ApiEnvelope<JobOpeningItem>>(`/hiring/openings/${id}`, payload)).data.data,
    listCandidates: async (params?: { jobId?: string; stage?: string; search?: string }) =>
        (await apiClient.get<ApiEnvelope<CandidateItem[]>>('/hiring/candidates', { params })).data.data,
    moveStage: async (id: string, payload: { stage: CandidateItem['stage']; notes?: string; offerSalaryCtc?: number | null }) =>
        (await apiClient.post<ApiEnvelope<CandidateItem>>(`/hiring/candidates/${id}/stage`, payload)).data.data,
    addInterview: async (
        id: string,
        payload: { roundName: string; scheduledAt: string; interviewerName: string; rating?: number | null; feedback?: string },
    ) => (await apiClient.post<ApiEnvelope<CandidateItem>>(`/hiring/candidates/${id}/interviews`, payload)).data.data,
    refer: async (payload: { jobId: string; fullName: string; email: string; phone?: string; notes?: string }) =>
        (await apiClient.post<ApiEnvelope<CandidateItem>>('/hiring/referrals', payload)).data.data,
};

export const performanceApi = {
    listGoals: async (employeeId?: string) =>
        (await apiClient.get<ApiEnvelope<GoalItem[]>>('/performance/goals', { params: { employeeId } })).data.data,
    createGoal: async (payload: { title: string; description?: string; metricTarget?: string; dueDate: string; employeeId?: string }) =>
        (await apiClient.post<ApiEnvelope<GoalItem>>('/performance/goals', payload)).data.data,
    checkIn: async (id: string, payload: { note: string; progressPercent: number; status?: GoalItem['status'] }) =>
        (await apiClient.post<ApiEnvelope<GoalItem>>(`/performance/goals/${id}/check-in`, payload)).data.data,
    listOneOnOnes: async () => (await apiClient.get<ApiEnvelope<OneOnOneItem[]>>('/performance/one-on-ones')).data.data,
    createOneOnOne: async (payload: { employeeId: string; meetingDate: string; agenda: string; notes?: string }) =>
        (await apiClient.post<ApiEnvelope<OneOnOneItem>>('/performance/one-on-ones', payload)).data.data,
    listCycles: async () => (await apiClient.get<ApiEnvelope<ReviewCycleItem[]>>('/performance/cycles')).data.data,
    createCycle: async (payload: { name: string; periodLabel: string; selfReviewDeadline: string; managerReviewDeadline: string }) =>
        (await apiClient.post<ApiEnvelope<ReviewCycleItem>>('/performance/cycles', payload)).data.data,
    launchCycle: async (id: string) =>
        (await apiClient.post<ApiEnvelope<unknown>>(`/performance/cycles/${id}/launch`)).data.data,
    listReviews: async () => (await apiClient.get<ApiEnvelope<PerformanceReviewItem[]>>('/performance/reviews')).data.data,
    submitSelf: async (id: string, payload: { summary: string; rating: number }) =>
        (await apiClient.post<ApiEnvelope<PerformanceReviewItem>>(`/performance/reviews/${id}/self`, payload)).data.data,
    submitPeer: async (id: string, payload: { summary: string; rating: number }) =>
        (await apiClient.post<ApiEnvelope<PerformanceReviewItem>>(`/performance/reviews/${id}/peer`, payload)).data.data,
    submitManager: async (id: string, payload: { summary: string; rating: number }) =>
        (await apiClient.post<ApiEnvelope<PerformanceReviewItem>>(`/performance/reviews/${id}/manager`, payload)).data.data,
    calibrate: async (id: string, rating: number) =>
        (await apiClient.post<ApiEnvelope<PerformanceReviewItem>>(`/performance/reviews/${id}/calibrate`, { rating })).data.data,
    release: async (id: string) =>
        (await apiClient.post<ApiEnvelope<PerformanceReviewItem>>(`/performance/reviews/${id}/release`)).data.data,
};

export const exitsApi = {
    resign: async (payload: { reason: string; proposedLwd: string; exitType?: string }) =>
        (await apiClient.post<ApiEnvelope<ExitCaseItem>>('/exits/resign', payload)).data.data,
    getMy: async () => (await apiClient.get<ApiEnvelope<ExitCaseItem | null>>('/exits/my')).data.data,
    list: async () => (await apiClient.get<ApiEnvelope<ExitCaseItem[]>>('/exits')).data.data,
    approve: async (id: string, lastWorkingDay: string) =>
        (await apiClient.post<ApiEnvelope<ExitCaseItem>>(`/exits/${id}/approve`, { lastWorkingDay })).data.data,
    toggleClearance: async (id: string, itemIndex: number, cleared: boolean) =>
        (await apiClient.post<ApiEnvelope<ExitCaseItem>>(`/exits/${id}/clearance`, { itemIndex, cleared })).data.data,
    settle: async (
        id: string,
        payload: {
            unpaidSalaryDays: number;
            leaveEncashmentDays: number;
            bonusOrReimbursement?: number;
            noticeShortfallRecovery?: number;
            assetRecovery?: number;
            deactivateEmployee?: boolean;
        },
    ) => (await apiClient.post<ApiEnvelope<ExitCaseItem>>(`/exits/${id}/settlement`, payload)).data.data,
};
