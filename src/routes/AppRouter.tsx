import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DocumentsHub } from '@/components/shared/DocumentsHub';
import { GoalsHub } from '@/components/shared/GoalsHub';
import { FeedbackHub } from '@/components/shared/FeedbackHub';
import { AppShellLayout } from '@/layouts/AppShellLayout';
import { AdminAssetsPage } from '@/pages/admin/AdminAssetsPage';
import { AdminAttendancePage } from '@/pages/admin/AdminAttendancePage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminExitsPage } from '@/pages/admin/AdminExitsPage';
import { AdminExpensesPage } from '@/pages/admin/AdminExpensesPage';
import { AdminHiringPage } from '@/pages/admin/AdminHiringPage';
import { AdminHolidaysPage } from '@/pages/admin/AdminHolidaysPage';
import { AdminLeavePage } from '@/pages/admin/AdminLeavePage';
import { AdminLettersPage } from '@/pages/admin/AdminLettersPage';
import { AdminReviewsPage } from '@/pages/admin/AdminReviewsPage';
import { AuditLogPage } from '@/pages/admin/AuditLogPage';
import { EmployeesPage } from '@/pages/admin/EmployeesPage';
import { OnboardingWizardPage } from '@/pages/admin/OnboardingWizardPage';
import { PayrollOverviewPage } from '@/pages/admin/PayrollOverviewPage';
import { PayrollRunsPage } from '@/pages/admin/PayrollRunsPage';
import { PayrollSettingsPage } from '@/pages/admin/PayrollSettingsPage';
import { SettingsPage } from '@/pages/admin/SettingsPage';
import { EmployeeAssetsPage } from '@/pages/employee/EmployeeAssetsPage';
import { EmployeeAttendancePage } from '@/pages/employee/EmployeeAttendancePage';
import { EmployeeDashboardPage } from '@/pages/employee/EmployeeDashboardPage';
import { EmployeeExitPage } from '@/pages/employee/EmployeeExitPage';
import { EmployeeExpensesPage } from '@/pages/employee/EmployeeExpensesPage';
import { EmployeeLeavePage } from '@/pages/employee/EmployeeLeavePage';
import { EmployeeLettersPage } from '@/pages/employee/EmployeeLettersPage';
import { EmployeePayslipsPage } from '@/pages/employee/EmployeePayslipsPage';
import { EmployeeReferralPage } from '@/pages/employee/EmployeeReferralPage';
import { EmployeeReviewsPage } from '@/pages/employee/EmployeeReviewsPage';
import { MyProfilePage } from '@/pages/employee/MyProfilePage';
import { MyTeamPage } from '@/pages/employee/MyTeamPage';
import { NotFoundPage } from '@/pages/misc/NotFoundPage';
import { CareersPage } from '@/pages/public/CareersPage';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { LoginRole } from '@/types/auth';
import { ProtectedRoute } from './ProtectedRoute';

const ALL_ADMIN: LoginRole[] = ['SYSTEM_ADMIN', 'OWNER', 'HR', 'FINANCE'];
const FULL_ADMIN: LoginRole[] = ['SYSTEM_ADMIN', 'OWNER', 'HR'];

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/careers" element={<CareersPage />} />

        {/* Admin Console Routes */}
        <Route element={<ProtectedRoute allowedRoles={ALL_ADMIN} />}>
          <Route path="/hr/admin" element={<AppShellLayout portal="admin" />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route
              path="onboard"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <OnboardingWizardPage />
                </ProtectedRoute>
              }
            />
            <Route path="attendance" element={<AdminAttendancePage />} />
            <Route
              path="leave"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <AdminLeavePage />
                </ProtectedRoute>
              }
            />
            <Route path="holidays" element={<AdminHolidaysPage />} />
            <Route
              path="feedback"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <FeedbackHub portal="admin" />
                </ProtectedRoute>
              }
            />
            <Route path="documents" element={<DocumentsHub portal="admin" />} />
            <Route path="payroll" element={<PayrollOverviewPage />} />
            <Route path="payroll/runs" element={<PayrollRunsPage />} />
            <Route path="payroll/settings" element={<PayrollSettingsPage />} />
            <Route path="expenses" element={<AdminExpensesPage />} />
            <Route path="assets" element={<AdminAssetsPage />} />
            <Route path="letters" element={<AdminLettersPage />} />
            <Route path="hiring" element={<AdminHiringPage />} />
            <Route
              path="performance/goals"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <GoalsHub portal="admin" />
                </ProtectedRoute>
              }
            />
            <Route path="performance/reviews" element={<AdminReviewsPage />} />
            <Route path="exits" element={<AdminExitsPage />} />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <AuditLogPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Route>

        {/* Employee Portal Routes */}
        <Route element={<ProtectedRoute requireEmployeeProfile />}>
          <Route path="/hr/employee" element={<AppShellLayout portal="employee" />}>
            <Route index element={<EmployeeDashboardPage />} />
            <Route path="attendance" element={<EmployeeAttendancePage />} />
            <Route path="leave" element={<EmployeeLeavePage />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="payslips" element={<EmployeePayslipsPage />} />
            <Route path="expenses" element={<EmployeeExpensesPage />} />
            <Route path="assets" element={<EmployeeAssetsPage />} />
            <Route path="letters" element={<EmployeeLettersPage />} />
            <Route path="exit" element={<EmployeeExitPage />} />
            <Route
              path="team"
              element={
                <ProtectedRoute requireManager>
                  <MyTeamPage />
                </ProtectedRoute>
              }
            />
            <Route path="goals" element={<GoalsHub portal="employee" />} />
            <Route path="reviews" element={<EmployeeReviewsPage defaultTab="my" />} />
            <Route path="peer-feedback" element={<EmployeeReviewsPage defaultTab="peer" />} />
            <Route path="feedback" element={<FeedbackHub portal="employee" />} />
            <Route path="documents" element={<DocumentsHub portal="employee" />} />
            <Route path="refer" element={<EmployeeReferralPage />} />
            <Route
              path="openings"
              element={
                <ProtectedRoute requireHiringManager>
                  <AdminHiringPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
