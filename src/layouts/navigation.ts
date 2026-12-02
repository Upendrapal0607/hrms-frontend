import { AuthUser, LoginRole } from '@/types/auth';

export type NavIconKey =
  | 'dashboard'
  | 'employees'
  | 'onboard'
  | 'attendance'
  | 'leave'
  | 'holidays'
  | 'feedback'
  | 'documents'
  | 'payroll'
  | 'runs'
  | 'settings'
  | 'expenses'
  | 'assets'
  | 'letters'
  | 'hiring'
  | 'goals'
  | 'reviews'
  | 'exits'
  | 'audit'
  | 'profile'
  | 'team'
  | 'refer'
  | 'peer';

export interface NavItem {
  label: string;
  path: string;
  icon: NavIconKey;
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
    items: [{ label: 'Dashboard', path: '/hr/admin', icon: 'dashboard', allowedRoles: ALL_ADMIN }],
  },
  {
    group: 'People',
    items: [
      { label: 'Employees', path: '/hr/admin/employees', icon: 'employees', allowedRoles: ALL_ADMIN },
      { label: 'Onboarding', path: '/hr/admin/onboard', icon: 'onboard', allowedRoles: FULL_ADMIN },
    ],
  },
  {
    group: 'Time',
    items: [
      { label: 'Attendance', path: '/hr/admin/attendance', icon: 'attendance', allowedRoles: ALL_ADMIN },
      { label: 'Leave', path: '/hr/admin/leave', icon: 'leave', allowedRoles: FULL_ADMIN },
      { label: 'Holidays', path: '/hr/admin/holidays', icon: 'holidays', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Company',
    items: [
      { label: 'Feedback', path: '/hr/admin/feedback', icon: 'feedback', allowedRoles: FULL_ADMIN },
      { label: 'Documents', path: '/hr/admin/documents', icon: 'documents', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Payroll',
    items: [
      { label: 'Overview', path: '/hr/admin/payroll', icon: 'payroll', allowedRoles: ALL_ADMIN },
      { label: 'Runs', path: '/hr/admin/payroll/runs', icon: 'runs', allowedRoles: ALL_ADMIN },
      { label: 'Settings', path: '/hr/admin/payroll/settings', icon: 'settings', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Operations',
    items: [
      { label: 'Expenses', path: '/hr/admin/expenses', icon: 'expenses', allowedRoles: ALL_ADMIN },
      { label: 'Assets', path: '/hr/admin/assets', icon: 'assets', allowedRoles: ALL_ADMIN },
      { label: 'Letters', path: '/hr/admin/letters', icon: 'letters', allowedRoles: ALL_ADMIN },
      { label: 'Hiring', path: '/hr/admin/hiring', icon: 'hiring', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Performance',
    items: [
      { label: 'Goals', path: '/hr/admin/performance/goals', icon: 'goals', allowedRoles: FULL_ADMIN },
      { label: 'Reviews', path: '/hr/admin/performance/reviews', icon: 'reviews', allowedRoles: ALL_ADMIN },
    ],
  },
  {
    group: 'Exits',
    items: [{ label: 'Exits', path: '/hr/admin/exits', icon: 'exits', allowedRoles: ALL_ADMIN }],
  },
  {
    group: 'Admin',
    items: [
      { label: 'Settings', path: '/hr/admin/settings', icon: 'settings', allowedRoles: FULL_ADMIN },
      { label: 'Audit log', path: '/hr/admin/audit', icon: 'audit', allowedRoles: FULL_ADMIN },
    ],
  },
];

export const EMPLOYEE_NAV_GROUPS: NavGroup[] = [
  {
    group: 'Me',
    items: [
      { label: 'Home', path: '/hr/employee', icon: 'dashboard' },
      { label: 'Attendance', path: '/hr/employee/attendance', icon: 'attendance' },
      { label: 'Leave', path: '/hr/employee/leave', icon: 'leave' },
      { label: 'Profile', path: '/hr/employee/profile', icon: 'profile' },
      { label: 'Payslips', path: '/hr/employee/payslips', icon: 'payroll' },
      { label: 'Expenses', path: '/hr/employee/expenses', icon: 'expenses' },
      { label: 'My assets', path: '/hr/employee/assets', icon: 'assets' },
      { label: 'My letters', path: '/hr/employee/letters', icon: 'letters' },
      { label: 'My exit', path: '/hr/employee/exit', icon: 'exits' },
    ],
  },
  {
    group: 'Work',
    items: [
      { label: 'My team', path: '/hr/employee/team', icon: 'team', requireManager: true },
      { label: 'My goals', path: '/hr/employee/goals', icon: 'goals' },
      { label: 'My reviews', path: '/hr/employee/reviews', icon: 'reviews' },
      { label: 'Peer feedback', path: '/hr/employee/peer-feedback', icon: 'peer' },
      { label: 'Feedback', path: '/hr/employee/feedback', icon: 'feedback' },
      { label: 'Documents', path: '/hr/employee/documents', icon: 'documents' },
      { label: 'Refer a candidate', path: '/hr/employee/refer', icon: 'refer' },
      { label: 'My openings', path: '/hr/employee/openings', icon: 'hiring', requireHiringManager: true },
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
