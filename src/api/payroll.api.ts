import { apiClient } from './client';
import type { ApiEnvelope } from '../types/auth';

export interface CompItem {
    _id: string;
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    annualCtc: number;
    monthlyGross: number;
    taxRegimeId: string;
    effectiveFrom: string;
    components: { code: string; name: string; kind: 'EARNING' | 'DEDUCTION'; amount: number }[];
}

export interface PayrollRunItem {
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    designation: string;
    workingDays: number;
    paidDays: number;
    lopDays: number;
    earnings: { code: string; name: string; amount: number }[];
    deductions: { code: string; name: string; amount: number }[];
    employerContribs: { code: string; name: string; amount: number }[];
    oneOffAdjustments: { title: string; kind: 'BONUS' | 'DEDUCTION'; amount: number }[];
    reimbursementsAmount: number;
    advanceDeduction: number;
    tdsMonthly: number;
    grossPay: number;
    totalDeductions: number;
    netPay: number;
    prevMonthNetPay: number | null;
    varianceAmount: number;
    payslipReleased: boolean;
}

export interface PayrollRun {
    _id: string;
    year: number;
    month: number;
    periodLabel: string;
    currency: string;
    countryPack: string;
    status: 'DRAFT' | 'LOCKED' | 'PAID';
    attendanceLocked: boolean;
    totalGross: number;
    totalDeductions: number;
    totalNetPay: number;
    totalEmployerContrib: number;
    warnings: { employeeId: string; employeeCode: string; employeeName: string; severity: 'WARN' | 'ERROR'; message: string }[];
    items: PayrollRunItem[];
    createdByName: string;
    lockedAt: string | null;
    paidAt: string | null;
}

export interface MyPayslipItem extends PayrollRunItem {
    runId: string;
    periodLabel: string;
    year: number;
    month: number;
    currency: string;
    paidAt: string | null;
}

export const payrollApi = {
    getOverview: async () =>
        (
            await apiClient.get<
                ApiEnvelope<{
                    currency: string;
                    countryPack: string;
                    payDay: number;
                    activeEmployeesCount: number;
                    configuredCompCount: number;
                    readinessAlerts: string[];
                    latestRun: PayrollRun | null;
                    recentRuns: PayrollRun[];
                }>
            >('/payroll/overview')
        ).data.data,
    listComp: async () => (await apiClient.get<ApiEnvelope<CompItem[]>>('/payroll/compensation')).data.data,
    upsertComp: async (payload: { employeeId: string; annualCtc: number; taxRegimeId?: string; effectiveFrom?: string }) =>
        (await apiClient.post<ApiEnvelope<CompItem>>('/payroll/compensation', payload)).data.data,
    listRuns: async () => (await apiClient.get<ApiEnvelope<PayrollRun[]>>('/payroll/runs')).data.data,
    createRun: async (year: number, month: number) =>
        (await apiClient.post<ApiEnvelope<PayrollRun>>('/payroll/runs', { year, month })).data.data,
    getRun: async (id: string) => (await apiClient.get<ApiEnvelope<PayrollRun>>(`/payroll/runs/${id}`)).data.data,
    addOneOff: async (runId: string, payload: { employeeId: string; title: string; kind: 'BONUS' | 'DEDUCTION'; amount: number }) =>
        (await apiClient.post<ApiEnvelope<PayrollRun>>(`/payroll/runs/${runId}/one-off`, payload)).data.data,
    lockRun: async (id: string) => (await apiClient.post<ApiEnvelope<PayrollRun>>(`/payroll/runs/${id}/lock`)).data.data,
    markPaid: async (id: string) => (await apiClient.post<ApiEnvelope<PayrollRun>>(`/payroll/runs/${id}/pay`)).data.data,
    getCountryPack: async (code: string) =>
        (await apiClient.get<ApiEnvelope<Record<string, unknown>>>(`/payroll/country-packs/${code}`)).data.data,
    getMyPayslips: async () => (await apiClient.get<ApiEnvelope<MyPayslipItem[]>>('/payroll/payslips/my')).data.data,
    getMyTaxDecl: async () =>
        (
            await apiClient.get<
                ApiEnvelope<{
                    regimes: { id: string; name: string; standardDeduction: number }[];
                    declaration: {
                        financialYear: string;
                        regimeId: string;
                        sections: { code: string; label: string; declaredAmount: number; approvedAmount: number }[];
                        status: string;
                    };
                }>
            >('/payroll/tax-declarations/my')
        ).data.data,
    upsertMyTaxDecl: async (payload: {
        financialYear: string;
        regimeId: string;
        sections: { code: string; label: string; declaredAmount: number }[];
    }) => (await apiClient.post<ApiEnvelope<unknown>>('/payroll/tax-declarations/my', payload)).data.data,
};
