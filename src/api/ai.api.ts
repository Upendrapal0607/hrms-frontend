import { apiClient } from './client';
import type { ApiEnvelope } from '../types/auth';

export interface AiConfigDto {
    enabled: boolean;
    provider: 'BUILTIN_RULE_ENGINE' | 'OPENAI' | 'ANTHROPIC' | 'GEMINI' | 'OLLAMA';
    modelName: string;
    baseUrl: string | null;
    hasApiKey: boolean;
    updatedByName: string;
}

export const aiApi = {
    getConfig: async () => (await apiClient.get<ApiEnvelope<AiConfigDto>>('/ai/config')).data.data,
    updateConfig: async (payload: {
        enabled: boolean;
        provider: AiConfigDto['provider'];
        modelName: string;
        baseUrl?: string | null;
        apiKey?: string | null;
    }) => (await apiClient.put<ApiEnvelope<AiConfigDto>>('/ai/config', payload)).data.data,
    askAssistant: async (prompt: string) =>
        (
            await apiClient.post<ApiEnvelope<{ answer: string; providerUsed: string; citations: string[] }>>(
                '/ai/assistant',
                { prompt },
            )
        ).data.data,
    screenCandidate: async (candidateId: string) =>
        (
            await apiClient.post<
                ApiEnvelope<{
                    candidateId: string;
                    candidateName: string;
                    jobTitle: string;
                    fitScore: number;
                    matchedSignals: string[];
                    recommendation: string;
                    suggestedQuestions: string[];
                }>
            >('/ai/screen-candidate', { candidateId })
        ).data.data,
    getInsights: async () =>
        (
            await apiClient.get<
                ApiEnvelope<{ insights: { severity: 'INFO' | 'WARN'; title: string; detail: string }[] }>
            >('/ai/insights')
        ).data.data,
};
