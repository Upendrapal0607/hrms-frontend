import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Clock, Lock, Plus, Search, Unlock, UserCheck, Wrench, X } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { settingsApi } from '@/api/settings.api';
import { attendanceApi } from '@/api/time.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export function AdminAttendancePage() {
  const { user } = useAuth();
  const isFullAdmin = user ? ['SYSTEM_ADMIN', 'OWNER', 'HR'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<string | null>('logs');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [corrStatus, setCorrStatus] = useState<string>('PENDING');

  const [isMonthLocked, setIsMonthLocked] = useState(false);

  // Manual upsert modal
  const [manualOpen, setManualOpen] = useState(false);
  const [empId, setEmpId] = useState<string | null>(null);
  const [manualDate, setManualDate] = useState(new Date().toISOString().slice(0, 10));
  const [manualIn, setManualIn] = useState('09:30');
  const [manualOut, setManualOut] = useState('18:30');
  const [manualReason, setManualReason] = useState('Regularizing punch entry');

  const { data: records = [] } = useQuery({
    queryKey: ['admin-attendance', search, fromDate, toDate],
    queryFn: () =>
      attendanceApi.listAdmin({
        search: search || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
  });

  const { data: allCorrections = [] } = useQuery({
    queryKey: ['admin-attendance-corrections'],
    queryFn: attendanceApi.listCorrections,
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-att'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
  });

  const corrections =
    corrStatus === 'ALL' ? allCorrections : allCorrections.filter((c) => c.status === corrStatus);

  const manualMutation = useMutation({
    mutationFn: () =>
      attendanceApi.manualUpsert({
        employeeId: empId!,
        attendanceDate: manualDate,
        clockInTime: manualIn,
        clockOutTime: manualOut || null,
        reason: manualReason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
      notifications.show({ title: 'Attendance saved', message: 'Manual record updated.', color: 'teal' });
      setManualOpen(false);
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const lockMutation = useMutation({
    mutationFn: (locked: boolean) => settingsApi.updateSection('leave', { isLocked: locked }),
    onSuccess: (_res, locked) => {
      setIsMonthLocked(locked);
      notifications.show({
        title: locked ? 'Attendance Period Locked' : 'Attendance Period Unlocked',
        message: locked ? 'Period locked for payroll preparation.' : 'Period unlocked for edits.',
        color: locked ? 'indigo' : 'teal',
      });
    },
  });

  const decisionMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      attendanceApi.decideCorrection(id, { decision }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-attendance-corrections'] });
      queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
      notifications.show({ title: 'Decision recorded', message: `Correction ${vars.decision.toLowerCase()}.`, color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Action failed', message: err.message, color: 'red' }),
  });

  const presentCount = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const lateCount = records.filter((r) => r.status === 'LATE').length;
  const pendingCorrCount = allCorrections.filter((c) => c.status === 'PENDING').length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Attendance Management"
        subtitle="Monitor daily clock-ins, approve employee correction requests, and lock attendance before payroll."
        actions={
          isFullAdmin ? (
            <Button leftSection={<Plus size={16} />} onClick={() => setManualOpen(true)}>
              Mark / Correct Attendance
            </Button>
          ) : null
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Visible Logs" value={records.length} icon={<Clock size={18} />} />
        <StatsCard label="Present / Late" value={presentCount} color="teal" icon={<UserCheck size={18} />} />
        <StatsCard label="Late Check-ins" value={lateCount} color="amber" icon={<AlertCircle size={18} />} />
        <StatsCard label="Pending Corrections" value={pendingCorrCount} color="indigo" icon={<Wrench size={18} />} />
      </SimpleGrid>

      {isFullAdmin && (
        <Card withBorder radius="md" p="md">
          <Group justify="space-between" wrap="wrap">
            <Group gap="sm">
              {isMonthLocked ? <Lock size={18} /> : <Unlock size={18} />}
              <div>
                <Text fw={600} size="sm">
                  Payroll Attendance & Leave Freeze
                </Text>
                <Text size="xs" c="dimmed">
                  Locking prevents retroactive edits during payroll finalization.
                </Text>
              </div>
            </Group>
            <Switch
              label={isMonthLocked ? 'Locked for Payroll' : 'Editable'}
              checked={isMonthLocked}
              onChange={(e) => lockMutation.mutate(e.currentTarget.checked)}
            />
          </Group>
        </Card>
      )}

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="logs">Daily Logs ({records.length})</Tabs.Tab>
          <Tabs.Tab value="corrections">
            Correction Queue{' '}
            {pendingCorrCount > 0 && (
              <Badge ml={6} size="xs" color="red" variant="filled">
                {pendingCorrCount}
              </Badge>
            )}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="logs">
          <Stack gap="md">
            <Group gap="sm" wrap="wrap">
              <TextInput
                placeholder="Search employee name or code..."
                leftSection={<Search size={15} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                w={260}
              />
              <TextInput type="date" placeholder="From" value={fromDate} onChange={(e) => setFromDate(e.currentTarget.value)} />
              <TextInput type="date" placeholder="To" value={toDate} onChange={(e) => setToDate(e.currentTarget.value)} />
            </Group>

            {records.length === 0 ? (
              <EmptyState icon={<Clock size={22} />} title="No attendance logs match" description="Try widening your date range or search query." />
            ) : (
              <Table.ScrollContainer minWidth={720}>
                <Table verticalSpacing="sm" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Date</Table.Th>
                      <Table.Th>Employee</Table.Th>
                      <Table.Th>Department</Table.Th>
                      <Table.Th>Status</Table.Th>
                      <Table.Th>Clock-in</Table.Th>
                      <Table.Th>Clock-out</Table.Th>
                      <Table.Th>Worked</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {records.map((r) => (
                      <Table.Tr key={r._id}>
                        <Table.Td fw={500}>{r.attendanceDate}</Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={600}>
                            {r.employeeName || r.employeeId}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {r.employeeCode}
                          </Text>
                        </Table.Td>
                        <Table.Td>{r.department || '—'}</Table.Td>
                        <Table.Td>
                          <StatusBadge status={r.status} />
                        </Table.Td>
                        <Table.Td>
                          {r.clockIn ? new Date(r.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                        </Table.Td>
                        <Table.Td>
                          {r.clockOut ? new Date(r.clockOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                        </Table.Td>
                        <Table.Td>
                          {Math.floor((r.workedMinutes || 0) / 60)}h {(r.workedMinutes || 0) % 60}m
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="corrections">
          <Stack gap="md">
            <Select
              w={220}
              value={corrStatus}
              onChange={(v) => setCorrStatus(v || 'PENDING')}
              data={[
                { value: 'PENDING', label: 'Pending Review' },
                { value: 'APPROVED', label: 'Approved' },
                { value: 'REJECTED', label: 'Rejected' },
                { value: 'ALL', label: 'All Corrections' },
              ]}
            />

            {corrections.length === 0 ? (
              <EmptyState icon={<Wrench size={22} />} title="No correction requests" description="Everything looks up to date." />
            ) : (
              <Table.ScrollContainer minWidth={720}>
                <Table verticalSpacing="sm" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Employee</Table.Th>
                      <Table.Th>Date</Table.Th>
                      <Table.Th>Issue Type</Table.Th>
                      <Table.Th>Reason</Table.Th>
                      <Table.Th>Status</Table.Th>
                      {isFullAdmin && <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {corrections.map((c) => (
                      <Table.Tr key={c._id}>
                        <Table.Td>
                          <Text size="sm" fw={600}>
                            {c.employeeName || c.employeeId}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {c.employeeCode}
                          </Text>
                        </Table.Td>
                        <Table.Td>{c.attendanceDate}</Table.Td>
                        <Table.Td>
                          <Badge variant="outline">{c.issueType}</Badge>
                        </Table.Td>
                        <Table.Td maw={260}>
                          <Text size="sm" lineClamp={2}>
                            {c.reason}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <StatusBadge status={c.status} />
                        </Table.Td>
                        {isFullAdmin && (
                          <Table.Td style={{ textAlign: 'right' }}>
                            {c.status === 'PENDING' ? (
                              <Group gap="xs" justify="flex-end">
                                <Button
                                  size="xs"
                                  color="teal"
                                  variant="light"
                                  leftSection={<Check size={14} />}
                                  loading={decisionMutation.isPending}
                                  onClick={() => decisionMutation.mutate({ id: c._id, decision: 'APPROVED' })}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="xs"
                                  color="red"
                                  variant="light"
                                  leftSection={<X size={14} />}
                                  loading={decisionMutation.isPending}
                                  onClick={() => decisionMutation.mutate({ id: c._id, decision: 'REJECTED' })}
                                >
                                  Reject
                                </Button>
                              </Group>
                            ) : (
                              <Text size="xs" c="dimmed">
                                Finalized
                              </Text>
                            )}
                          </Table.Td>
                        )}
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Tabs.Panel>
      </Tabs>

      <Modal opened={manualOpen} onClose={() => setManualOpen(false)} title="Mark / Correct Attendance" centered>
        <Stack gap="md">
          <Select
            label="Employee"
            searchable
            placeholder="Select employee"
            value={empId}
            onChange={setEmpId}
            data={(employeesResp?.data || []).map((e) => ({
              value: e._id,
              label: `${e.employeeCode} — ${e.fullName}`,
            }))}
            required
          />
          <TextInput label="Date" type="date" value={manualDate} onChange={(e) => setManualDate(e.currentTarget.value)} required />
          <Group grow>
            <TextInput label="Clock-in (HH:mm)" value={manualIn} onChange={(e) => setManualIn(e.currentTarget.value)} required />
            <TextInput label="Clock-out (HH:mm)" value={manualOut} onChange={(e) => setManualOut(e.currentTarget.value)} />
          </Group>
          <Textarea label="Reason" value={manualReason} onChange={(e) => setManualReason(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button loading={manualMutation.isPending} disabled={!empId || !manualReason.trim()} onClick={() => manualMutation.mutate()}>
              Save Record
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
