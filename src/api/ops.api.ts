import { apiClient } from './client';
import type { ApiEnvelope } from '../types/auth';

export interface AssetItem {
    _id: string;
    assetTag: string;
    name: string;
    category: 'LAPTOP' | 'MONITOR' | 'PHONE' | 'ACCESSORY' | 'SOFTWARE_LICENSE' | 'OTHER';
    brand: string;
    serialNumber: string;
    purchaseDate: string | null;
    purchaseCost: number;
    currency: string;
    warrantyExpiry: string | null;
    condition: 'NEW' | 'GOOD' | 'FAIR' | 'DAMAGED';
    status: 'AVAILABLE' | 'ASSIGNED' | 'MAINTENANCE' | 'RETIRED';
    assignedToEmployeeId: string | null;
    assignedToName: string | null;
    assignedAt: string | null;
    notes: string;
}

export interface AssetRequestItem {
    _id: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    assetCategory: AssetItem['category'];
    justification: string;
    urgency: 'LOW' | 'MEDIUM' | 'HIGH';
    status: 'PENDING' | 'APPROVED' | 'FULFILLED' | 'REJECTED';
    reviewNote: string | null;
    createdAt: string;
}

export interface LetterItem {
    _id: string;
    letterNumber: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    designation: string;
    type: 'OFFER' | 'APPOINTMENT' | 'BONAFIDE' | 'EXPERIENCE' | 'RELIEVING' | 'INCREMENT' | 'ADDRESS_PROOF' | 'CUSTOM';
    title: string;
    subject: string;
    bodyContent: string;
    signatoryName: string;
    signatoryTitle: string;
    issuedAt: string;
    status: 'ISSUED' | 'REVOKED';
}

export interface LetterRequestItem {
    _id: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    type: LetterItem['type'];
    purpose: string;
    status: 'PENDING' | 'ISSUED' | 'REJECTED';
    linkedLetterId: string | null;
    reviewNote: string | null;
    createdAt: string;
}

export interface ExpenseBillLine {
    billDate: string;
    category: 'TRAVEL' | 'MEALS' | 'LODGING' | 'EQUIPMENT' | 'SOFTWARE' | 'TRAINING' | 'OTHER';
    description: string;
    amount: number;
    receiptFileId?: string | null;
}

export interface ExpenseClaimItem {
    _id: string;
    claimNumber: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    title: string;
    currency: string;
    bills: ExpenseBillLine[];
    totalAmount: number;
    status: 'SUBMITTED' | 'MANAGER_APPROVED' | 'FINANCE_APPROVED' | 'PAID' | 'REJECTED';
    managerReviewedBy: string | null;
    financeReviewedBy: string | null;
    paymentReference: string | null;
    rejectionReason: string | null;
    createdAt: string;
}

export interface SalaryAdvanceItem {
    _id: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    amount: number;
    currency: string;
    reason: string;
    repaymentMonths: number;
    monthlyInstallment: number;
    remainingBalance: number;
    status: 'PENDING' | 'APPROVED' | 'DISBURSED' | 'SETTLED' | 'REJECTED';
    reviewedByName: string | null;
    reviewNote: string | null;
    createdAt: string;
}

export const assetsApi = {
    list: async (params?: { status?: string; category?: string; search?: string }) =>
        (await apiClient.get<ApiEnvelope<AssetItem[]>>('/assets', { params })).data.data,
    getMy: async () =>
        (
            await apiClient.get<
                ApiEnvelope<{ assignedAssets: AssetItem[]; requests: AssetRequestItem[] }>
            >('/assets/my')
        ).data.data,
    create: async (payload: Partial<AssetItem>) =>
        (await apiClient.post<ApiEnvelope<AssetItem>>('/assets', payload)).data.data,
    update: async (id: string, payload: Partial<AssetItem>) =>
        (await apiClient.patch<ApiEnvelope<AssetItem>>(`/assets/${id}`, payload)).data.data,
    assign: async (id: string, employeeId: string) =>
        (await apiClient.post<ApiEnvelope<AssetItem>>(`/assets/${id}/assign`, { employeeId })).data.data,
    returnAsset: async (id: string, condition: AssetItem['condition']) =>
        (await apiClient.post<ApiEnvelope<AssetItem>>(`/assets/${id}/return`, { condition })).data.data,
    listRequests: async (status?: string) =>
        (await apiClient.get<ApiEnvelope<AssetRequestItem[]>>('/assets/requests', { params: { status } })).data.data,
    createRequest: async (payload: { assetCategory: AssetItem['category']; justification: string; urgency: 'LOW' | 'MEDIUM' | 'HIGH' }) =>
        (await apiClient.post<ApiEnvelope<AssetRequestItem>>('/assets/requests', payload)).data.data,
    decideRequest: async (id: string, payload: { decision: 'APPROVED' | 'FULFILLED' | 'REJECTED'; reviewNote?: string }) =>
        (await apiClient.post<ApiEnvelope<AssetRequestItem>>(`/assets/requests/${id}/decision`, payload)).data.data,
};

export const lettersApi = {
    list: async (params?: { type?: string; search?: string }) =>
        (await apiClient.get<ApiEnvelope<LetterItem[]>>('/letters', { params })).data.data,
    getMy: async () =>
        (await apiClient.get<ApiEnvelope<{ letters: LetterItem[]; requests: LetterRequestItem[] }>>('/letters/my')).data.data,
    issue: async (payload: {
        employeeId: string;
        type: LetterItem['type'];
        title: string;
        subject: string;
        bodyContent: string;
        signatoryName: string;
        signatoryTitle?: string;
        signatureDataUrl?: string | null;
        signatureFileId?: string | null;
        linkedRequestId?: string | null;
    }) => (await apiClient.post<ApiEnvelope<LetterItem>>('/letters', payload)).data.data,
    listRequests: async (status?: string) =>
        (await apiClient.get<ApiEnvelope<LetterRequestItem[]>>('/letters/requests', { params: { status } })).data.data,
    createRequest: async (payload: { type: LetterItem['type']; purpose: string }) =>
        (await apiClient.post<ApiEnvelope<LetterRequestItem>>('/letters/requests', payload)).data.data,
    rejectRequest: async (id: string, reviewNote?: string) =>
        (await apiClient.post<ApiEnvelope<LetterRequestItem>>(`/letters/requests/${id}/reject`, { reviewNote })).data.data,
};

export const expensesApi = {
    getMy: async () =>
        (await apiClient.get<ApiEnvelope<{ claims: ExpenseClaimItem[]; advances: SalaryAdvanceItem[] }>>('/expenses/my')).data.data,
    submitClaim: async (payload: { title: string; currency: string; bills: ExpenseBillLine[] }) =>
        (await apiClient.post<ApiEnvelope<ExpenseClaimItem>>('/expenses/claims', payload)).data.data,
    listClaims: async (params?: { status?: string; search?: string }) =>
        (await apiClient.get<ApiEnvelope<ExpenseClaimItem[]>>('/expenses/claims', { params })).data.data,
    decideClaim: async (
        id: string,
        payload: { action: 'MANAGER_APPROVE' | 'FINANCE_APPROVE' | 'MARK_PAID' | 'REJECT'; note?: string; paymentReference?: string },
    ) => (await apiClient.post<ApiEnvelope<ExpenseClaimItem>>(`/expenses/claims/${id}/decision`, payload)).data.data,
    listAdvances: async (status?: string) =>
        (await apiClient.get<ApiEnvelope<SalaryAdvanceItem[]>>('/expenses/advances', { params: { status } })).data.data,
    requestAdvance: async (payload: { amount: number; currency: string; reason: string; repaymentMonths: number }) =>
        (await apiClient.post<ApiEnvelope<SalaryAdvanceItem>>('/expenses/advances', payload)).data.data,
    decideAdvance: async (id: string, payload: { decision: 'APPROVED' | 'DISBURSED' | 'SETTLED' | 'REJECTED'; reviewNote?: string }) =>
        (await apiClient.post<ApiEnvelope<SalaryAdvanceItem>>(`/expenses/advances/${id}/decision`, payload)).data.data,
};
