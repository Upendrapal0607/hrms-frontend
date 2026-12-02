import { ApiEnvelope, LoginRole } from '@/types/auth';
import { apiClient } from './client';

export interface EmployeeDto {
  _id: string;
  userId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  workEmail: string;
  workPhone: string | null;
  photoFileId: string | null;
  department: string;
  designation: string;
  managerId: string | null;
  managerName?: string | null;
  joiningDate: string;
  noticePeriodDays: number | null;
  status: 'ACTIVE' | 'INACTIVE';
  loginRole: LoginRole;
  canEditProfile: boolean;
  profileSetupDone: boolean;
  personal: Record<string, string>;
  bank: Record<string, string | null>;
  experiences: Array<{ company: string; jobTitle: string; from: string; to: string; description: string }>;
  education: Array<{ school: string; degree: string; fieldOfStudy: string; completed: string }>;
  identityDocs: Array<{ docTypeKey: string; docNumber: string; frontFileId: string | null; backFileId: string | null }>;
  documents: Array<{ category: string; title: string; fileId: string; sizeBytes: number; uploadedAt: string }>;
}

export const employeesApi = {
  async list(params: {
    page?: number;
    limit?: number;
    search?: string;
    department?: string;
    status?: string;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }) {
    const res = await apiClient.get<ApiEnvelope<EmployeeDto[]>>('/employees', { params });
    return res.data;
  },

  async getNextCode(): Promise<string> {
    const res = await apiClient.get<ApiEnvelope<{ nextCode: string }>>('/employees/next-code');
    return res.data.data.nextCode;
  },

  async onboard(payload: Record<string, unknown>): Promise<EmployeeDto> {
    const res = await apiClient.post<ApiEnvelope<EmployeeDto>>('/employees/onboard', payload);
    return res.data.data;
  },

  async getOne(idOrCode: string): Promise<EmployeeDto> {
    const res = await apiClient.get<ApiEnvelope<EmployeeDto>>(`/employees/${idOrCode}`);
    return res.data.data;
  },

  async update(idOrCode: string, payload: Record<string, unknown>): Promise<EmployeeDto> {
    const res = await apiClient.patch<ApiEnvelope<EmployeeDto>>(`/employees/${idOrCode}`, payload);
    return res.data.data;
  },

  async resetPassword(idOrCode: string, password?: string) {
    const res = await apiClient.post<
      ApiEnvelope<{ employeeCode: string; temporaryPassword: string }>
    >(`/employees/${idOrCode}/reset-password`, password ? { password } : {});
    return res.data.data;
  },

  async remove(idOrCode: string): Promise<void> {
    await apiClient.delete(`/employees/${idOrCode}`);
  },

  async exportXlsx(params: { search?: string; department?: string; status?: string }): Promise<Blob> {
    const res = await apiClient.get<Blob>('/employees/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },

  async importXlsx(file: File): Promise<{ created: number; errors: Array<{ row: number; message: string }> }> {
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post<
      ApiEnvelope<{ created: number; errors: Array<{ row: number; message: string }> }>
    >('/employees/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async getMyProfile(): Promise<EmployeeDto> {
    const res = await apiClient.get<ApiEnvelope<EmployeeDto>>('/me/profile');
    return res.data.data;
  },

  async updateMyProfile(payload: Record<string, unknown>): Promise<EmployeeDto> {
    const res = await apiClient.patch<ApiEnvelope<EmployeeDto>>('/me/profile', payload);
    return res.data.data;
  },
};
