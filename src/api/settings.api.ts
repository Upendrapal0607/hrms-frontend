import { ApiEnvelope } from '@/types/auth';
import { apiClient } from './client';

export interface ListItem {
  _id: string;
  name: string;
  isStandard: boolean;
  isActive: boolean;
}

export interface AuditLogItem {
  _id: string;
  occurredAt: string;
  actorLabel: string;
  area: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  summary: string;
}

export const settingsApi = {
  async getAll(): Promise<Record<string, any>> {
    const res = await apiClient.get<ApiEnvelope<Record<string, any>>>('/settings');
    return res.data.data;
  },

  async updateSection(section: string, payload: unknown): Promise<Record<string, any>> {
    const res = await apiClient.put<ApiEnvelope<Record<string, any>>>(`/settings/${section}`, payload);
    return res.data.data;
  },

  async listDepartments(): Promise<ListItem[]> {
    const res = await apiClient.get<ApiEnvelope<ListItem[]>>('/lists/departments');
    return res.data.data;
  },

  async addDepartment(name: string): Promise<ListItem> {
    const res = await apiClient.post<ApiEnvelope<ListItem>>('/lists/departments', { name });
    return res.data.data;
  },

  async deleteDepartment(id: string): Promise<void> {
    await apiClient.delete(`/lists/departments/${id}`);
  },

  async listDesignations(): Promise<ListItem[]> {
    const res = await apiClient.get<ApiEnvelope<ListItem[]>>('/lists/designations');
    return res.data.data;
  },

  async addDesignation(name: string): Promise<ListItem> {
    const res = await apiClient.post<ApiEnvelope<ListItem>>('/lists/designations', { name });
    return res.data.data;
  },

  async deleteDesignation(id: string): Promise<void> {
    await apiClient.delete(`/lists/designations/${id}`);
  },

  async listAuditLogs(params: {
    page?: number;
    limit?: number;
    search?: string;
    area?: string;
    actor?: string;
  }) {
    const res = await apiClient.get<{
      data: AuditLogItem[];
      meta: { page: number; limit: number; total: number };
      filters: { actors: string[]; areas: string[] };
    }>('/audit-logs', { params });
    return res.data;
  },
};
