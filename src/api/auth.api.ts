import { ApiEnvelope, AuthUser, LoginResponse } from '@/types/auth';
import { apiClient } from './client';

export const authApi = {
  async login(identifier: string, password: string): Promise<LoginResponse> {
    const res = await apiClient.post<ApiEnvelope<LoginResponse>>('/auth/login', {
      identifier,
      password,
    });
    return res.data.data;
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<ApiEnvelope<AuthUser>>('/auth/me');
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};
