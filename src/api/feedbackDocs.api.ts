import { apiClient } from './client';
import type { ApiEnvelope } from '../types/auth';

export interface FeedbackItem {
    _id: string;
    authorUserId: string;
    authorEmployeeId: string | null;
    authorName: string;
    recipientEmployeeId: string;
    recipientName: string;
    recipientDepartment: string;
    type: 'PRAISE' | 'CONSTRUCTIVE' | 'PEER';
    visibility: 'PUBLIC' | 'PRIVATE_TO_RECIPIENT' | 'MANAGER_ONLY';
    badge: string | null;
    message: string;
    tags: string[];
    likeCount: number;
    likedByMe: boolean;
    createdAt: string;
}

export interface CompanyDocumentItem {
    _id: string;
    title: string;
    category: 'POLICY' | 'HANDBOOK' | 'TEMPLATE' | 'EMPLOYEE_DOC' | 'COMPLIANCE';
    description: string;
    content: string | null;
    fileId: string | null;
    fileName: string | null;
    mimeType: string | null;
    sizeBytes: number | null;
    targetRole: 'ALL' | 'MANAGERS' | 'HR_FINANCE' | 'SPECIFIC_EMPLOYEE';
    targetEmployeeId: string | null;
    requiresAcknowledgement: boolean;
    isPublished: boolean;
    version: string;
    uploadedByName: string;
    acknowledgementCount: number;
    acknowledgedByMe: boolean;
    myAcknowledgedAt: string | null;
    createdAt: string;
}

export const feedbackApi = {
    list: async (params?: { tab?: 'wall' | 'received' | 'given' | 'all'; type?: string; search?: string }) =>
        (await apiClient.get<ApiEnvelope<FeedbackItem[]>>('/feedback', { params })).data,
    create: async (payload: {
        recipientEmployeeId: string;
        type: 'PRAISE' | 'CONSTRUCTIVE' | 'PEER';
        visibility: 'PUBLIC' | 'PRIVATE_TO_RECIPIENT' | 'MANAGER_ONLY';
        badge?: string | null;
        message: string;
        tags?: string[];
    }) => (await apiClient.post<ApiEnvelope<FeedbackItem>>('/feedback', payload)).data.data,
    toggleLike: async (id: string) =>
        (await apiClient.post<ApiEnvelope<{ _id: string; likeCount: number; likedByMe: boolean }>>(`/feedback/${id}/like`)).data.data,
    remove: async (id: string) =>
        (await apiClient.delete<ApiEnvelope<{ deleted: boolean }>>(`/feedback/${id}`)).data.data,
};

export const documentsApi = {
    list: async (params?: {
        category?: string;
        search?: string;
        pendingAckOnly?: boolean;
        includeUnpublished?: boolean;
    }) => (await apiClient.get<ApiEnvelope<CompanyDocumentItem[]>>('/documents', { params })).data.data,
    create: async (payload: {
        title: string;
        category: CompanyDocumentItem['category'];
        description?: string;
        content?: string | null;
        fileId?: string | null;
        fileName?: string | null;
        mimeType?: string | null;
        sizeBytes?: number | null;
        targetRole: CompanyDocumentItem['targetRole'];
        targetEmployeeId?: string | null;
        requiresAcknowledgement: boolean;
        isPublished: boolean;
        version?: string;
    }) => (await apiClient.post<ApiEnvelope<CompanyDocumentItem>>('/documents', payload)).data.data,
    update: async (id: string, payload: Partial<CompanyDocumentItem>) =>
        (await apiClient.patch<ApiEnvelope<CompanyDocumentItem>>(`/documents/${id}`, payload)).data.data,
    acknowledge: async (id: string) =>
        (
            await apiClient.post<
                ApiEnvelope<{
                    _id: string;
                    acknowledgedByMe: boolean;
                    myAcknowledgedAt: string;
                    acknowledgementCount: number;
                }>
            >(`/documents/${id}/acknowledge`)
        ).data.data,
    listAcknowledgements: async (id: string) =>
        (
            await apiClient.get<
                ApiEnvelope<{
                    documentId: string;
                    title: string;
                    version: string;
                    acknowledged: { userId: string; employeeId: string | null; fullName: string; acknowledgedAt: string }[];
                    pendingEmployees: { _id: string; employeeCode: string; fullName: string; department: string }[];
                }>
            >(`/documents/${id}/acknowledgements`)
        ).data.data,
    remove: async (id: string) =>
        (await apiClient.delete<ApiEnvelope<{ deleted: boolean }>>(`/documents/${id}`)).data.data,
};
