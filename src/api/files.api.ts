import { ApiEnvelope } from '@/types/auth';
import { apiClient } from './client';

export interface UploadedFileDto {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
}

export const filesApi = {
  async upload(file: File): Promise<UploadedFileDto> {
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post<ApiEnvelope<UploadedFileDto>>('/files/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async downloadBlob(fileId: string): Promise<Blob> {
    const res = await apiClient.get<Blob>(`/files/${fileId}/download`, {
      responseType: 'blob',
    });
    return res.data;
  },

  async triggerDownload(apiPath: string, fallbackFilename: string): Promise<void> {
    const res = await apiClient.get<Blob>(apiPath, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = fallbackFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
