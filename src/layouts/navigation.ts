import { AuthUser, LoginRole } from '@/types/auth';

export interface NavItem {
  label: string;
  path: string;
  allowedRoles?: LoginRole[];
  requireManager?: boolean;
  requireHiringManager?: boolean;
}

export interface NavGroup {
  group: string;
  items: NavItem[];
}

const FULL_ADMIN: LoginRole[] = ['SYSTEM_ADMIN', 'OWNER', 'HR'];
const ALL_ADMIN: LoginRole[] = ['SYSTEM_ADMIN', 'OWNER', 'HR', 'FINANCE'];

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    group: 'Overview',
    items: [{ label: 'Dashboard', path: '/hr/admin', allowedRoles: ALL_ADMIN }],
  },
  {
    group: 'People',
    items: [
      { label: 'Employees', path: '/hr/admin/employees', allowedRoles: ALL_ADMIN },
      { label: 'Onboarding', path: '/hr/admin/onboard', allowedRoles: FULL_ADMIN },
    ],
  },
  {
    group: 'Time',
    items: [
      { label: 'Attendance', path: '/hr/admin/attendance', allowedRoles: ALL_ADMIN },
      { label: 'Leave', path: '/hr/admin/leave', allowedRoles: FULL_ADMIN },
      { label: 'Holidays', path: '/hr/admin/holidays', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Company',
    items: [
      { label: 'Feedback', path: '/hr/admin/feedback', allowedRoles: FULL_ADMIN },
      { label: 'Documents', path: '/hr/admin/documents', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Payroll',
    items: [
      { label: 'Overview', path: '/hr/admin/payroll', allowedRoles: ALL_ADMIN },
      { label: 'Runs', path: '/hr/admin/payroll/runs', allowedRoles: ALL_ADMIN },
      { label: 'Settings', path: '/hr/admin/payroll/settings', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Operations',
    items: [
      { label: 'Expenses', path: '/hr/admin/expenses', allowedRoles: ALL_ADMIN },
      { label: 'Assets', path: '/hr/admin/assets', allowedRoles: ALL_ADMIN },
      { label: 'Letters', path: '/hr/admin/letters', allowedRoles: ALL_ADMIN },
      { label: 'Hiring', path: '/hr/admin/hiring', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Performance',
    items: [
      { label: 'Goals', path: '/hr/admin/performance/goals', allowedRoles: FULL_ADMIN },
      { label: 'Reviews', path: '/hr/admin/performance/reviews', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Exits',
    items: [{ label: 'Exits', path: '/hr/admin/exits', allowedRoles: ALL_ADMIN }],
  },
  {
    group: 'Admin',
    items: [
      { label: 'Settings', path: '/hr/admin/settings', allowedRoles: FULL_ADMIN },
      { label: 'Audit log', path: '/hr/admin/audit', allowedRoles: FULL_ADMIN },
    ],
  },
];

export const EMPLOYEE_NAV_GROUPS: NavGroup[] = [
  {
    group: 'Me',
    items: [
      { label: 'Home', path: '/hr/employee' },
      { label: 'Attendance', path: '/hr/employee/attendance' },
      { label: 'Leave', path: '/hr/employee/leave' },
      { label: 'Profile', path: '/hr/employee/profile' },
      { label: 'Payslips', path: '/hr/employee/payslips' },
      { label: 'Expenses', path: '/hr/employee/expenses' },
      { label: 'My assets', path: '/hr/employee/assets' },
      { label: 'My letters', path: '/hr/employee/letters' },
      { label: 'My exit', path: '/hr/employee/exit' },
    ],
  },
  {
    group: 'Work',
    items: [
      { label: 'My team', path: '/hr/employee/team', requireManager: true },
      { label: 'My goals', path: '/hr/employee/goals' },
      { label: 'My reviews', path: '/hr/employee/reviews' },
      { label: 'Peer feedback', path: '/hr/employee/peer-feedback' },
      { label: 'Feedback', path: '/hr/employee/feedback' },
      { label: 'Documents', path: '/hr/employee/documents' },
      { label: 'Refer a candidate', path: '/hr/employee/refer' },
      { label: 'My openings', path: '/hr/employee/openings', requireHiringManager: true },
    ],
  },
];

export function filterNavGroups(groups: NavGroup[], user: AuthUser): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (item.allowedRoles && !item.allowedRoles.includes(user.loginRole)) return false;
        if (item.requireManager && !user.isManager) return false;
        if (item.requireHiringManager && !user.isHiringManager) return false;
        return true;
      }),
    }))
    .filter((g) => g.items.length > 0);
}
