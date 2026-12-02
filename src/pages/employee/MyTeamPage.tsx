import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Check, Receipt, Target, Users, X } from 'lucide-react';
import { expensesApi } from '@/api/ops.api';
import { portalApi } from '@/api/portal.api';
import { leaveApi } from '@/api/time.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';

export function MyTeamPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string | null>('roster');

  const { data } = useQuery({
    queryKey: ['team-summary'],
    queryFn: portalApi.getTeamSummary,
  });

  const leaveMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      leaveApi.decideRequest(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-summary'] });
      notifications.show({ title: 'Updated', message: 'Team leave request processed.', color: 'teal' });
    },
  });

  const expenseMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'MANAGER_APPROVE' | 'REJECT' }) =>
      expensesApi.decideClaim(id, { action }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-summary'] });
      notifications.show({ title: 'Updated', message: 'Expense claim routed.', color: 'teal' });
    },
  });

  const reports = data?.directReports || [];
  const leaves = data?.pendingLeaveRequests || [];
  const expenses = data?.pendingExpenseClaims || [];
  const goals = data?.teamGoals || [];
  const oneOnOnes = data?.teamOneOnOnes || [];
  const reviews = data?.teamReviews || [];

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Team Hub"
        subtitle={`Manager view for ${data?.manager || ''} — attendance, approvals, OKRs, 1:1s, and appraisal reviews.`}
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Direct Reports" value={reports.length} icon={<Users size={18} />} />
        <StatsCard label="Leave Approvals" value={leaves.length} color="amber" icon={<Calendar size={18} />} />
        <StatsCard label="Expense Approvals" value={expenses.length} color="indigo" icon={<Receipt size={18} />} />
        <StatsCard label="Team Goals" value={goals.length} color="teal" icon={<Target size={18} />} />
      </SimpleGrid>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="roster">Roster & Attendance ({reports.length})</Tabs.Tab>
          <Tabs.Tab value="leaves">Leave Approvals ({leaves.length})</Tabs.Tab>
          <Tabs.Tab value="expenses">Expense Step 1 ({expenses.length})</Tabs.Tab>
          <Tabs.Tab value="goals">Goals ({goals.length})</Tabs.Tab>
          <Tabs.Tab value="reviews">1:1s & Reviews ({oneOnOnes.length + reviews.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="roster">
          {reports.length === 0 ? (
            <EmptyState icon={<Users size={22} />} title="No direct reports assigned" description="Employees reporting to you appear here." />
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {reports.map((r) => (
                <Card key={r._id} withBorder radius="md" p="md">
                  <Group justify="space-between" mb={6}>
                    <Badge variant="light">{r.employeeCode}</Badge>
                    <StatusBadge status={r.todayAttendance?.status || 'NOT_IN'} />
                  </Group>
                  <Text fw={700}>{r.fullName}</Text>
                  <Text size="xs" c="dimmed">
                    {r.designation} · {r.department}
                  </Text>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="leaves">
          {leaves.length === 0 ? (
            <EmptyState icon={<Calendar size={22} />} title="No pending leave requests" description="Your team's leave queue is clear." />
          ) : (
            <Table verticalSpacing="sm" withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Employee</Table.Th>
                  <Table.Th>Leave Type</Table.Th>
                  <Table.Th>Dates</Table.Th>
                  <Table.Th>Days</Table.Th>
                  <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {leaves.map((l) => (
                  <Table.Tr key={l._id}>
                    <Table.Td fw={600}>{l.employeeName}</Table.Td>
                    <Table.Td>{l.leaveTypeName}</Table.Td>
                    <Table.Td>
                      {l.startDate} → {l.endDate}
                    </Table.Td>
                    <Table.Td>{l.totalDays}</Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Group gap="xs" justify="flex-end">
                        <Button size="xs" color="teal" variant="light" leftSection={<Check size={13} />} onClick={() => leaveMutation.mutate({ id: l._id, decision: 'APPROVED' })}>
                          Approve
                        </Button>
                        <Button size="xs" color="red" variant="light" leftSection={<X size={13} />} onClick={() => leaveMutation.mutate({ id: l._id, decision: 'REJECTED' })}>
                          Reject
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="expenses">
          {expenses.length === 0 ? (
            <EmptyState icon={<Receipt size={22} />} title="No expense claims pending manager sign-off" description="Submitted claims from your direct reports appear here." />
          ) : (
            <Table verticalSpacing="sm" withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Claim #</Table.Th>
                  <Table.Th>Employee</Table.Th>
                  <Table.Th>Title</Table.Th>
                  <Table.Th>Amount</Table.Th>
                  <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {expenses.map((ex) => (
                  <Table.Tr key={ex._id}>
                    <Table.Td fw={700}>{ex.claimNumber}</Table.Td>
                    <Table.Td>{ex.employeeName}</Table.Td>
                    <Table.Td>{ex.title}</Table.Td>
                    <Table.Td fw={700}>
                      {ex.currency} {ex.totalAmount.toFixed(2)}
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Group gap="xs" justify="flex-end">
                        <Button size="xs" color="teal" variant="light" onClick={() => expenseMutation.mutate({ id: ex._id, action: 'MANAGER_APPROVE' })}>
                          Approve Step 1
                        </Button>
                        <Button size="xs" color="red" variant="subtle" onClick={() => expenseMutation.mutate({ id: ex._id, action: 'REJECT' })}>
                          Reject
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="goals">
          {goals.length === 0 ? (
            <EmptyState icon={<Target size={22} />} title="No team goals yet" description="Goals owned by direct reports appear here." />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {goals.map((g) => (
                <Card key={g._id} withBorder p="md" radius="md">
                  <Group justify="space-between" mb={6}>
                    <Text fw={700} size="sm">
                      {g.employeeName}
                    </Text>
                    <StatusBadge status={g.status} />
                  </Group>
                  <Text size="sm" mb="xs">
                    {g.title}
                  </Text>
                  <Progress value={g.progressPercent} size="sm" radius="xl" />
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="reviews">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Card withBorder p="md" radius="md">
              <Text fw={700} mb="sm">
                Recent 1:1 Meetings
              </Text>
              {oneOnOnes.length === 0 ? (
                <Text size="sm" c="dimmed">
                  No 1:1 notes logged yet.
                </Text>
              ) : (
                oneOnOnes.map((m) => (
                  <Group key={m._id} justify="space-between" py={4}>
                    <Text size="sm">
                      <strong>{m.employeeName}</strong> — {m.agenda}
                    </Text>
                    <Badge size="xs">{m.meetingDate}</Badge>
                  </Group>
                ))
              )}
            </Card>
            <Card withBorder p="md" radius="md">
              <Text fw={700} mb="sm">
                Team Appraisal Reviews
              </Text>
              {reviews.length === 0 ? (
                <Text size="sm" c="dimmed">
                  No active reviews for your team.
                </Text>
              ) : (
                reviews.map((r) => (
                  <Group key={r._id} justify="space-between" py={4}>
                    <Text size="sm">
                      <strong>{r.employeeName}</strong> ({r.cycleName})
                    </Text>
                    <StatusBadge status={r.stage} />
                  </Group>
                ))
              )}
            </Card>
          </SimpleGrid>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
