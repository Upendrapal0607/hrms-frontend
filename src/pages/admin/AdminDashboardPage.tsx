import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  CalendarOff,
  CheckCircle2,
  Clock,
  DollarSign,
  History,
  Receipt,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { aiApi } from '@/api/ai.api';
import { portalApi } from '@/api/portal.api';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { useAuth } from '@/context/AuthContext';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: portalApi.getAdminSummary,
  });

  const { data: insightsData } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: aiApi.getInsights,
  });

  if (isLoading) {
    return (
      <Stack gap="md">
        <Skeleton height={40} width={260} />
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
          <Skeleton height={100} />
          <Skeleton height={100} />
          <Skeleton height={100} />
          <Skeleton height={100} />
        </SimpleGrid>
      </Stack>
    );
  }

  if (error || !data) {
    return (
      <Alert color="red" title="Failed to load Admin overview">
        Could not reach the WorkDoo backend API. Verify the backend server is running.
      </Alert>
    );
  }

  const m = data.metrics;
  const maxDept = Math.max(1, ...data.departmentBreakdown.map((d) => d.count));

  return (
    <Stack gap="lg">
      <PageHeader
        title={`Workforce Overview`}
        subtitle={`Signed in as ${user?.fullName || ''} (${data.viewerRole})`}
        actions={
          data.capabilities.canOnboard ? (
            <Button leftSection={<UserPlus size={15} />} onClick={() => navigate('/hr/admin/onboard')}>
              Onboard Employee
            </Button>
          ) : null
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard
          label="Active Employees"
          value={m.activeEmployeesCount}
          subtitle={`${m.totalAccounts} system accounts`}
          icon={<Users size={18} />}
          onClick={() => navigate('/hr/admin/employees')}
        />
        <StatsCard
          label="Present Today"
          value={m.presentToday}
          subtitle={`${m.workingNow} clocked in right now`}
          color="teal"
          icon={<CheckCircle2 size={18} />}
          onClick={() => navigate('/hr/admin/attendance')}
        />
        <StatsCard
          label="Pending Expenses"
          value={m.pendingExpenseClaims}
          subtitle="Claims awaiting approval/pay"
          color="indigo"
          icon={<Receipt size={18} />}
          onClick={() => navigate('/hr/admin/expenses')}
        />
        <StatsCard
          label={data.restrictedFinanceView ? 'Latest Payroll Net' : 'Pending Leaves'}
          value={
            data.restrictedFinanceView
              ? data.latestPayrollRun
                ? `${data.latestPayrollRun.currency} ${data.latestPayrollRun.totalNetPay.toLocaleString()}`
                : 'No Run'
              : (m.pendingLeaveRequests ?? 0)
          }
          subtitle={data.restrictedFinanceView ? data.latestPayrollRun?.periodLabel : 'Requests awaiting review'}
          color="amber"
          icon={data.restrictedFinanceView ? <DollarSign size={18} /> : <CalendarOff size={18} />}
          onClick={() => navigate(data.restrictedFinanceView ? '/hr/admin/payroll/runs' : '/hr/admin/leave')}
        />
      </SimpleGrid>

      {(insightsData?.insights || []).length > 0 && (
        <Alert color="indigo" icon={<Sparkles size={18} />} title="AI Workforce Insights">
          <Stack gap={4}>
            {insightsData?.insights.slice(0, 4).map((ins, i) => (
              <Text key={i} size="sm">
                <Badge size="xs" color={ins.severity === 'WARN' ? 'amber' : 'indigo'} mr={6}>
                  {ins.severity}
                </Badge>
                <strong>{ins.title}:</strong> {ins.detail}
              </Text>
            ))}
          </Stack>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, lg: 3 }} spacing="md">
        <Card withBorder radius="md" p="lg">
          <Group justify="space-between" mb="sm">
            <Title order={5}>Action Queues</Title>
            <Clock size={16} />
          </Group>
          <Stack gap="xs">
            {!data.restrictedFinanceView && (
              <>
                <Button variant="subtle" justify="space-between" fullWidth onClick={() => navigate('/hr/admin/leave')}>
                  <span>Leave Requests Pending</span>
                  <Badge>{m.pendingLeaveRequests ?? 0}</Badge>
                </Button>
                <Button variant="subtle" justify="space-between" fullWidth onClick={() => navigate('/hr/admin/attendance')}>
                  <span>Attendance Corrections</span>
                  <Badge>{m.pendingCorrections ?? 0}</Badge>
                </Button>
                <Button variant="subtle" justify="space-between" fullWidth onClick={() => navigate('/hr/admin/assets')}>
                  <span>Asset Requests</span>
                  <Badge>{m.pendingAssetRequests ?? 0}</Badge>
                </Button>
                <Button variant="subtle" justify="space-between" fullWidth onClick={() => navigate('/hr/admin/letters')}>
                  <span>Letter Requests</span>
                  <Badge>{m.pendingLetterRequests ?? 0}</Badge>
                </Button>
                <Button variant="subtle" justify="space-between" fullWidth onClick={() => navigate('/hr/admin/hiring')}>
                  <span>Open Hiring Roles ({m.openJobs ?? 0})</span>
                  <Badge color="teal">{m.activeCandidates ?? 0} cand.</Badge>
                </Button>
              </>
            )}
            <Button variant="subtle" justify="space-between" fullWidth onClick={() => navigate('/hr/admin/expenses')}>
              <span>Expenses Needing Action</span>
              <Badge color="indigo">{m.pendingExpenseClaims}</Badge>
            </Button>
          </Stack>
        </Card>

        <Card withBorder radius="md" p="lg">
          <Group justify="space-between" mb="sm">
            <Title order={5}>Headcount by Department</Title>
            <Briefcase size={16} />
          </Group>
          <Stack gap="sm">
            {data.departmentBreakdown.map((d) => (
              <div key={d.department}>
                <Group justify="space-between" mb={4}>
                  <Text size="sm" fw={500}>
                    {d.department}
                  </Text>
                  <Text size="xs" fw={700}>
                    {d.count}
                  </Text>
                </Group>
                <Progress value={(d.count / maxDept) * 100} size="sm" radius="xl" />
              </div>
            ))}
          </Stack>
        </Card>

        <Card withBorder radius="md" p="lg">
          <Group justify="space-between" mb="sm">
            <Title order={5}>
              {data.restrictedFinanceView ? 'Latest Payroll Run' : 'Recent Activity'}
            </Title>
            <History size={16} />
          </Group>
          {data.restrictedFinanceView ? (
            data.latestPayrollRun ? (
              <Stack gap="xs">
                <Text fw={700} size="lg">
                  {data.latestPayrollRun.periodLabel}
                </Text>
                <Badge>{data.latestPayrollRun.status}</Badge>
                <Text size="sm">
                  Net Pay: {data.latestPayrollRun.currency} {data.latestPayrollRun.totalNetPay.toLocaleString()}
                </Text>
                <Button size="xs" onClick={() => navigate('/hr/admin/payroll/runs')}>
                  Open Payroll Run
                </Button>
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">
                No payroll runs created yet.
              </Text>
            )
          ) : data.recentAuditLogs.length === 0 ? (
            <Text size="sm" c="dimmed">
              No recent activity logged yet.
            </Text>
          ) : (
            <Stack gap="xs">
              {data.recentAuditLogs.map((a) => (
                <div key={a._id} style={{ borderBottom: '1px solid var(--mantine-color-default-border)', paddingBottom: 6 }}>
                  <Text size="xs" fw={600} lineClamp={1}>
                    {a.summary}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {a.actorLabel} · {new Date(a.occurredAt).toLocaleDateString()}
                  </Text>
                </div>
              ))}
            </Stack>
          )}
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
