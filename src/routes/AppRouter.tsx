import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShellLayout } from '@/layouts/AppShellLayout';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { EmployeeDashboardPage } from '@/pages/employee/EmployeeDashboardPage';
import { ModulePlaceholderPage } from '@/pages/misc/ModulePlaceholderPage';
import { NotFoundPage } from '@/pages/misc/NotFoundPage';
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
        <Route
          path="/careers"
          element={
            <ModulePlaceholderPage
              title="Careers"
              description="Public job board and candidate application portal."
              phaseModule="Phase 3 · M9 Hiring"
            />
          }
        />

        {/* Admin Console Routes */}
        <Route element={<ProtectedRoute allowedRoles={ALL_ADMIN} />}>
          <Route path="/hr/admin" element={<AppShellLayout portal="admin" />}>
            <Route index element={<AdminDashboardPage />} />
            <Route
              path="employees"
              element={
                <ModulePlaceholderPage
                  title="Employees"
                  description="Directory, bulk import/export, and 8-tab employee profiles."
                  phaseModule="Phase 3 · M2 Employees"
                />
              }
            />
            <Route
              path="onboard"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <ModulePlaceholderPage
                    title="Onboarding"
                    description="4-step employee onboarding wizard."
                    phaseModule="Phase 3 · M2 Employees"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <ModulePlaceholderPage
                  title="Attendance"
                  description="Shift policy, attendance log, and correction requests."
                  phaseModule="Phase 3 · M3 Attendance"
                />
              }
            />
            <Route
              path="leave"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <ModulePlaceholderPage
                    title="Leave"
                    description="Leave requests, balances, adjustments, and calendar."
                    phaseModule="Phase 3 · M4 Leave"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="holidays"
              element={
                <ModulePlaceholderPage
                  title="Holidays"
                  description="National, regional, and optional holiday calendar."
                  phaseModule="Phase 3 · M3 Holidays"
                />
              }
            />
            <Route
              path="feedback"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <ModulePlaceholderPage
                    title="Feedback"
                    description="Continuous organizational feedback and ratings."
                    phaseModule="Phase 3 · M5 Feedback"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="documents"
              element={
                <ModulePlaceholderPage
                  title="Documents"
                  description="Company policies, handbooks, and department-targeted files."
                  phaseModule="Phase 3 · M5 Documents"
                />
              }
            />
            <Route
              path="payroll"
              element={
                <ModulePlaceholderPage
                  title="Payroll Overview"
                  description="Pay schedule summary, readiness alerts, and cost trend."
                  phaseModule="Phase 3 · M8 Payroll"
                />
              }
            />
            <Route
              path="payroll/runs"
              element={
                <ModulePlaceholderPage
                  title="Payroll Runs"
                  description="Draft, lock, pay, and export monthly payroll runs."
                  phaseModule="Phase 3 · M8 Payroll"
                />
              }
            />
            <Route
              path="payroll/settings"
              element={
                <ModulePlaceholderPage
                  title="Payroll Settings"
                  description="Country packs, formula components, statutory, and tax slabs."
                  phaseModule="Phase 3 · M8 Payroll"
                />
              }
            />
            <Route
              path="expenses"
              element={
                <ModulePlaceholderPage
                  title="Expenses"
                  description="Two-step expense approvals, advances, and payouts."
                  phaseModule="Phase 3 · M7 Expenses"
                />
              }
            />
            <Route
              path="assets"
              element={
                <ModulePlaceholderPage
                  title="Assets"
                  description="Equipment register, assignments, and requests."
                  phaseModule="Phase 3 · M6 Assets"
                />
              }
            />
            <Route
              path="letters"
              element={
                <ModulePlaceholderPage
                  title="Letters"
                  description="Issued letters, PDF generation, and employee requests."
                  phaseModule="Phase 3 · M6 Letters"
                />
              }
            />
            <Route
              path="hiring"
              element={
                <ModulePlaceholderPage
                  title="Hiring"
                  description="Job openings, Kanban pipelines, interviews, and offers."
                  phaseModule="Phase 3 · M9 Hiring"
                />
              }
            />
            <Route
              path="performance/goals"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <ModulePlaceholderPage
                    title="Goals"
                    description="Organizational and employee goals and check-ins."
                    phaseModule="Phase 3 · M10 Performance"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="performance/reviews"
              element={
                <ModulePlaceholderPage
                  title="Reviews"
                  description="Performance review cycles, calibration, and ratings summary."
                  phaseModule="Phase 3 · M10 Performance"
                />
              }
            />
            <Route
              path="exits"
              element={
                <ModulePlaceholderPage
                  title="Exits"
                  description="Resignations, clearance checklists, and F&F settlements."
                  phaseModule="Phase 3 · M11 Exits"
                />
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <ModulePlaceholderPage
                    title="Settings"
                    description="11-tab organization, module, and AI configuration."
                    phaseModule="Phase 3 · M1 Settings"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit"
              element={
                <ProtectedRoute allowedRoles={FULL_ADMIN}>
                  <ModulePlaceholderPage
                    title="Audit log"
                    description="Immutable chronological event log across all modules."
                    phaseModule="Phase 3 · M1 Audit"
                  />
                </ProtectedRoute>
              }
            />
          </Route>
        </Route>

        {/* Employee Portal Routes */}
        <Route element={<ProtectedRoute requireEmployeeProfile />}>
          <Route path="/hr/employee" element={<AppShellLayout portal="employee" />}>
            <Route index element={<EmployeeDashboardPage />} />
            <Route
              path="attendance"
              element={
                <ModulePlaceholderPage
                  title="My Attendance"
                  description="Clock in/out, calendar/table log, and correction requests."
                  phaseModule="Phase 3 · M3 Attendance"
                />
              }
            />
            <Route
              path="leave"
              element={
                <ModulePlaceholderPage
                  title="My Leave"
                  description="Leave balance breakdown, apply for leave, and request history."
                  phaseModule="Phase 3 · M4 Leave"
                />
              }
            />
            <Route
              path="profile"
              element={
                <ModulePlaceholderPage
                  title="My Profile"
                  description="Personal, identity, bank, and employment documents."
                  phaseModule="Phase 3 · M2 Employees"
                />
              }
            />
            <Route
              path="payslips"
              element={
                <ModulePlaceholderPage
                  title="Payslips"
                  description="Finalised monthly payslips and tax declarations."
                  phaseModule="Phase 3 · M8 Payroll"
                />
              }
            />
            <Route
              path="expenses"
              element={
                <ModulePlaceholderPage
                  title="My Expenses"
                  description="Multi-bill expense claims and advance requests."
                  phaseModule="Phase 3 · M7 Expenses"
                />
              }
            />
            <Route
              path="assets"
              element={
                <ModulePlaceholderPage
                  title="My Assets"
                  description="Assigned company hardware and asset requests."
                  phaseModule="Phase 3 · M6 Assets"
                />
              }
            />
            <Route
              path="letters"
              element={
                <ModulePlaceholderPage
                  title="My Letters"
                  description="Issued HR letters and letter requests."
                  phaseModule="Phase 3 · M6 Letters"
                />
              }
            />
            <Route
              path="exit"
              element={
                <ModulePlaceholderPage
                  title="My Exit"
                  description="Resignation submission, clearance, and settlement status."
                  phaseModule="Phase 3 · M11 Exits"
                />
              }
            />
            <Route
              path="team"
              element={
                <ProtectedRoute requireManager>
                  <ModulePlaceholderPage
                    title="My Team"
                    description="Direct reports, approvals, attendance, goals, 1:1s, and reviews."
                    phaseModule="Phase 3 · M12 Manager Hub"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="goals"
              element={
                <ModulePlaceholderPage
                  title="My Goals"
                  description="Goals, check-ins, and 1:1 notes."
                  phaseModule="Phase 3 · M10 Performance"
                />
              }
            />
            <Route
              path="reviews"
              element={
                <ModulePlaceholderPage
                  title="My Reviews"
                  description="Self reviews and released cycle ratings."
                  phaseModule="Phase 3 · M10 Performance"
                />
              }
            />
            <Route
              path="peer-feedback"
              element={
                <ModulePlaceholderPage
                  title="Peer Feedback"
                  description="Peer review nominations and feedback submissions."
                  phaseModule="Phase 3 · M10 Performance"
                />
              }
            />
            <Route
              path="feedback"
              element={
                <ModulePlaceholderPage
                  title="Feedback"
                  description="Received and given continuous feedback."
                  phaseModule="Phase 3 · M5 Feedback"
                />
              }
            />
            <Route
              path="documents"
              element={
                <ModulePlaceholderPage
                  title="Documents"
                  description="Published company policies and handbooks."
                  phaseModule="Phase 3 · M5 Documents"
                />
              }
            />
            <Route
              path="refer"
              element={
                <ModulePlaceholderPage
                  title="Refer a Candidate"
                  description="Submit employee referrals for open positions."
                  phaseModule="Phase 3 · M9 Hiring"
                />
              }
            />
            <Route
              path="openings"
              element={
                <ProtectedRoute requireHiringManager>
                  <ModulePlaceholderPage
                    title="My Openings"
                    description="Hiring pipeline for assigned openings."
                    phaseModule="Phase 3 · M9 Hiring"
                  />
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
