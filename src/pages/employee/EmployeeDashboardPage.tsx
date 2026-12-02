import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CalendarOff,
  Clock,
  FileWarning,
  Laptop,
  LogIn,
  LogOut,
  Receipt,
  Target,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { portalApi } from '@/api/portal.api';
import { attendanceApi } from '@/api/time.api';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';

export function EmployeeDashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['employee-summary'],
    queryFn: portalApi.getEmployeeSummary,
  });

  const clockInMut = useMutation({
    mutationFn: attendanceApi.clockIn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-summary'] });
      notifications.show({ title: 'Clocked In', message: 'Shift started!', color: 'teal' });
    },
  });

  const clockOutMut = useMutation({
    mutationFn: attendanceApi.clockOut,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-summary'] });
      notifications.show({ title: 'Clocked Out', message: 'Logged hours for today.', color: 'indigo' });
    },
  });

  if (isLoading) {
    return (
      <Stack gap="md">
        <Skeleton height={40} width={280} />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Skeleton height={120} />
          <Skeleton height={120} />
        </SimpleGrid>
      </Stack>
    );
  }

  if (error || !data) {
    return (
      <Alert color="red" title="Failed to load Employee Portal">
        Could not reach the WorkDoo backend API.
      </Alert>
    );
  }

  const todayAtt = data.todayAttendance;
  const totalLeaveRemaining = data.leaveBalances.reduce((s, b) => s + b.remainingDays, 0);

  return (
    <Stack gap="lg">
      <PageHeader
        title={`Welcome back, ${data.viewer.fullName}`}
        subtitle={`Shift ${data.shiftPolicy.shiftStart} – ${data.shiftPolicy.shiftEnd} (${data.shiftPolicy.timezone})`}
        actions={
          <Group gap="sm">
            {data.viewer.isManager && (
              <Button variant="light" leftSection={<Users size={15} />} onClick={() => navigate('/hr/employee/team')}>
                My Team Hub
              </Button>
            )}
            {!todayAtt?.clockIn && (
              <Button color="teal" leftSection={<LogIn size={15} />} loading={clockInMut.isPending} onClick={() => clockInMut.mutate()}>
                Clock In
              </Button>
            )}
            {todayAtt?.clockIn && !todayAtt?.clockOut && (
              <Button color="indigo" leftSection={<LogOut size={15} />} loading={clockOutMut.isPending} onClick={() => clockOutMut.mutate()}>
                Clock Out
              </Button>
            )}
          </Group>
        }
      />

      {data.pendingAckDocsCount > 0 && (
        <Alert color="amber" icon={<FileWarning size={18} />} title="Mandatory Policy Acknowledgement Pending">
          <Group justify="space-between">
            <Text size="sm">You have {data.pendingAckDocsCount} policy document(s) waiting for your sign-off.</Text>
            <Button size="xs" variant="light" color="amber" onClick={() => navigate('/hr/employee/documents')}>
              Review Policies
            </Button>
          </Group>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard
          label="Today Status"
          value={todayAtt?.status || 'Not In'}
          color="teal"
          icon={<Clock size={18} />}
          onClick={() => navigate('/hr/employee/attendance')}
        />
        <StatsCard
          label="Leave Remaining"
          value={`${totalLeaveRemaining.toFixed(1)}d`}
          subtitle={`${data.pendingLeaveCount} pending request(s)`}
          color="indigo"
          icon={<CalendarOff size={18} />}
          onClick={() => navigate('/hr/employee/leave')}
        />
        <StatsCard
          label="Active Goals"
          value={data.activeGoalsCount}
          color="amber"
          icon={<Target size={18} />}
          onClick={() => navigate('/hr/employee/goals')}
        />
        <StatsCard
          label="Assigned Assets"
          value={data.assignedAssetsCount}
          icon={<Laptop size={18} />}
          onClick={() => navigate('/hr/employee/assets')}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Card withBorder p="lg" radius="md">
          <Group justify="space-between" mb="sm">
            <Text fw={700}>Latest Payslip & Balances</Text>
            <Receipt size={16} />
          </Group>
          {data.latestPayslip ? (
            <Stack gap="xs">
              <Text size="xs" c="dimmed">
                Period: {data.latestPayslip.periodLabel}
              </Text>
              <Text fw={800} size="1.4rem" c="teal">
                {data.latestPayslip.currency} {data.latestPayslip.netPay.toLocaleString()}
              </Text>
              <Button size="xs" variant="light" onClick={() => navigate('/hr/employee/payslips')}>
                View & Download Payslips
              </Button>
            </Stack>
          ) : (
            <Text size="sm" c="dimmed">
              No released payslips yet.
            </Text>
          )}
        </Card>

        <Card withBorder p="lg" radius="md">
          <Group justify="space-between" mb="sm">
            <Text fw={700}>Recent Praise Wall</Text>
            <Award size={16} />
          </Group>
          {data.recentPraise.length === 0 ? (
            <Text size="sm" c="dimmed">
              No recent praise posts. Be the first to celebrate a colleague!
            </Text>
          ) : (
            <Stack gap="xs">
              {data.recentPraise.map((p) => (
                <div key={p._id} style={{ borderBottom: '1px solid var(--mantine-color-default-border)', paddingBottom: 6 }}>
                  <Group justify="space-between">
                    <Text size="xs" fw={700}>
                      {p.recipientName} ← {p.authorName}
                    </Text>
                    {p.badge && (
                      <Badge size="xs" color="amber" variant="light">
                        {p.badge}
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c="dimmed" lineClamp={2}>
                    {p.message}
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
