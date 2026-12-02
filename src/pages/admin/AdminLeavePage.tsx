import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  NumberInput,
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
import { CalendarOff, Check, Clock, Download, Edit2, Layers, Plus, Search, Sliders, Users, X } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { filesApi } from '@/api/files.api';
import { LeaveTypeItem, leaveApi } from '@/api/time.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';

export function AdminLeavePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string | null>('requests');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(2026);

  // Leave type modal
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<LeaveTypeItem | null>(null);
  const [typeCode, setTypeCode] = useState('');
  const [typeName, setTypeName] = useState('');
  const [daysPerYear, setDaysPerYear] = useState(12);
  const [isPaid, setIsPaid] = useState(true);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [accrualType, setAccrualType] = useState<'YEARLY' | 'MONTHLY'>('MONTHLY');
  const [carryForwardMax, setCarryForwardMax] = useState(0);
  const [allowHalfDays, setAllowHalfDays] = useState(true);
  const [prorate, setProrate] = useState(true);

  // Adjust balance modal
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjEmpId, setAdjEmpId] = useState<string | null>(null);
  const [adjTypeId, setAdjTypeId] = useState<string | null>(null);
  const [adjDelta, setAdjDelta] = useState(1);
  const [adjReason, setAdjReason] = useState('');

  const { data: requests = [] } = useQuery({
    queryKey: ['admin-leave-requests', statusFilter, search],
    queryFn: () =>
      leaveApi.listAdminRequests({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: search || undefined,
      }),
  });

  const { data: types = [] } = useQuery({
    queryKey: ['leave-types-all'],
    queryFn: () => leaveApi.listTypes(true),
  });

  const { data: balances = [] } = useQuery({
    queryKey: ['admin-leave-balances', year],
    queryFn: () => leaveApi.listAdminBalances(year),
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-leave'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      leaveApi.decideRequest(id, decision),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-leave-requests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-leave-balances'] });
      notifications.show({
        title: `Leave ${vars.decision.toLowerCase()}`,
        message: 'Leave balance and employee schedule updated.',
        color: vars.decision === 'APPROVED' ? 'teal' : 'gray',
      });
    },
    onError: (err: Error) => notifications.show({ title: 'Action failed', message: err.message, color: 'red' }),
  });

  const saveTypeMutation = useMutation({
    mutationFn: () => {
      const payload = {
        code: typeCode,
        name: typeName,
        daysPerYear,
        isPaid,
        isUnlimited,
        accrualType,
        carryForwardMaxDays: carryForwardMax,
        allowHalfDays,
        prorateJoinersLeavers: prorate,
      };
      return editingType ? leaveApi.updateType(editingType._id, payload) : leaveApi.createType(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-types-all'] });
      notifications.show({ title: 'Leave policy saved', message: `"${typeName}" updated.`, color: 'teal' });
      setTypeModalOpen(false);
    },
    onError: (err: Error) => notifications.show({ title: 'Save failed', message: err.message, color: 'red' }),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      leaveApi.adjustBalance({
        employeeId: adjEmpId!,
        leaveTypeId: adjTypeId!,
        leaveYear: year,
        deltaDays: adjDelta,
        reason: adjReason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leave-balances'] });
      notifications.show({ title: 'Balance adjusted', message: 'Employee leave balance updated.', color: 'teal' });
      setAdjOpen(false);
      setAdjReason('');
    },
    onError: (err: Error) => notifications.show({ title: 'Adjustment failed', message: err.message, color: 'red' }),
  });

  const openCreateType = () => {
    setEditingType(null);
    setTypeCode('');
    setTypeName('');
    setDaysPerYear(12);
    setIsPaid(true);
    setIsUnlimited(false);
    setAccrualType('MONTHLY');
    setCarryForwardMax(0);
    setAllowHalfDays(true);
    setProrate(true);
    setTypeModalOpen(true);
  };

  const openEditType = (t: LeaveTypeItem) => {
    setEditingType(t);
    setTypeCode(t.code);
    setTypeName(t.name);
    setDaysPerYear(t.daysPerYear);
    setIsPaid(t.isPaid);
    setIsUnlimited(t.isUnlimited);
    setAccrualType(t.accrualType);
    setCarryForwardMax(t.carryForwardMaxDays || 0);
    setAllowHalfDays(t.allowHalfDays);
    setProrate(t.prorateJoinersLeavers);
    setTypeModalOpen(true);
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Leave Administration"
        subtitle="Review time-off requests, configure accrual rules, and adjust employee leave balances."
        actions={
          <Group gap="sm">
            <Button variant="light" leftSection={<Sliders size={15} />} onClick={() => setAdjOpen(true)}>
              Adjust Balance
            </Button>
            <Button leftSection={<Plus size={15} />} onClick={openCreateType}>
              New Leave Type
            </Button>
          </Group>
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Matching Requests" value={requests.length} icon={<CalendarOff size={18} />} />
        <StatsCard label="Pending Approval" value={pendingCount} color="amber" icon={<Clock size={18} />} />
        <StatsCard label="Active Leave Types" value={types.filter((t) => !t.isArchived).length} color="indigo" icon={<Layers size={18} />} />
        <StatsCard label="Tracked Balances" value={balances.length} color="teal" icon={<Users size={18} />} />
      </SimpleGrid>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="requests">Requests Queue</Tabs.Tab>
          <Tabs.Tab value="balances">Employee Balances</Tabs.Tab>
          <Tabs.Tab value="types">Leave Types & Policies</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="requests">
          <Stack gap="md">
            <Group gap="sm">
              <TextInput
                placeholder="Search employee or reason..."
                leftSection={<Search size={15} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                w={260}
              />
              <Select
                w={180}
                value={statusFilter}
                onChange={(v) => setStatusFilter(v || 'PENDING')}
                data={[
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'REJECTED', label: 'Rejected' },
                  { value: 'CANCELLED', label: 'Cancelled' },
                  { value: 'ALL', label: 'All Statuses' },
                ]}
              />
            </Group>

            {requests.length === 0 ? (
              <EmptyState icon={<CalendarOff size={22} />} title="No leave requests" description="No requests match your current filter." />
            ) : (
              <Table.ScrollContainer minWidth={720}>
                <Table verticalSpacing="sm" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Employee</Table.Th>
                      <Table.Th>Leave Type</Table.Th>
                      <Table.Th>Dates</Table.Th>
                      <Table.Th>Days</Table.Th>
                      <Table.Th>Reason</Table.Th>
                      <Table.Th>Status</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {requests.map((r) => (
                      <Table.Tr key={r._id}>
                        <Table.Td>
                          <Text size="sm" fw={600}>
                            {r.employeeName || r.employeeId}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {r.employeeCode} · {r.department}
                          </Text>
                        </Table.Td>
                        <Table.Td>{r.leaveTypeName}</Table.Td>
                        <Table.Td>
                          {r.startDate} → {r.endDate}
                        </Table.Td>
                        <Table.Td fw={600}>{r.totalDays}</Table.Td>
                        <Table.Td maw={220}>
                          <Text size="sm" lineClamp={2}>
                            {r.reason}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <StatusBadge status={r.status} />
                        </Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          {r.status === 'PENDING' ? (
                            <Group gap="xs" justify="flex-end">
                              <Button
                                size="xs"
                                color="teal"
                                variant="light"
                                leftSection={<Check size={14} />}
                                loading={decideMutation.isPending}
                                onClick={() => decideMutation.mutate({ id: r._id, decision: 'APPROVED' })}
                              >
                                Approve
                              </Button>
                              <Button
                                size="xs"
                                color="red"
                                variant="light"
                                leftSection={<X size={14} />}
                                loading={decideMutation.isPending}
                                onClick={() => decideMutation.mutate({ id: r._id, decision: 'REJECTED' })}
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
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="balances">
          <Stack gap="md">
            <Group justify="space-between">
              <Select w={120} value={String(year)} onChange={(v) => v && setYear(Number(v))} data={['2025', '2026', '2027']} />
              <Button
                variant="default"
                leftSection={<Download size={15} />}
                onClick={() => filesApi.triggerDownload(`/leave/balances/export?year=${year}`, `leave-balances-${year}.xlsx`)}
              >
                Export Excel (.xlsx)
              </Button>
            </Group>

            <Table.ScrollContainer minWidth={700}>
              <Table verticalSpacing="xs" highlightOnHover withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Employee</Table.Th>
                    <Table.Th>Leave Type</Table.Th>
                    <Table.Th>Accrued</Table.Th>
                    <Table.Th>Carried Over</Table.Th>
                    <Table.Th>Taken</Table.Th>
                    <Table.Th>Pending</Table.Th>
                    <Table.Th>Available</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {balances.map((b) => (
                    <Table.Tr key={b._id}>
                      <Table.Td>
                        <Text size="sm" fw={600}>
                          {b.employeeName || b.employeeId}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {b.employeeCode}
                        </Text>
                      </Table.Td>
                      <Table.Td>{b.leaveTypeName}</Table.Td>
                      <Table.Td>{b.accrued}</Table.Td>
                      <Table.Td>{b.carriedIn}</Table.Td>
                      <Table.Td>{b.taken}</Table.Td>
                      <Table.Td>{b.pending}</Table.Td>
                      <Table.Td fw={700}>{b.available}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="types">
          <Table.ScrollContainer minWidth={700}>
            <Table verticalSpacing="sm" highlightOnHover withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Name</Table.Th>
                  <Table.Th>Quota</Table.Th>
                  <Table.Th>Accrual</Table.Th>
                  <Table.Th>Pay</Table.Th>
                  <Table.Th>Carry Forward</Table.Th>
                  <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {types.map((t) => (
                  <Table.Tr key={t._id}>
                    <Table.Td>
                      <Text fw={600} size="sm">
                        {t.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t.code}
                      </Text>
                    </Table.Td>
                    <Table.Td>{t.isUnlimited ? 'Unlimited' : `${t.daysPerYear} days/yr`}</Table.Td>
                    <Table.Td>{t.accrualType}</Table.Td>
                    <Table.Td>
                      <Badge variant="light" color={t.isPaid ? 'teal' : 'gray'}>
                        {t.isPaid ? 'Paid' : 'Unpaid (LOP)'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{t.carryForwardMaxDays ?? 0} days</Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <ActionIcon variant="subtle" onClick={() => openEditType(t)} aria-label="Edit leave type">
                        <Edit2 size={15} />
                      </ActionIcon>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Tabs.Panel>
      </Tabs>

      <Modal
        opened={typeModalOpen}
        onClose={() => setTypeModalOpen(false)}
        title={editingType ? 'Edit Leave Type' : 'Create Leave Type'}
        centered
      >
        <Stack gap="sm">
          <TextInput
            label="Code (lowercase_underscore)"
            placeholder="e.g. paternal"
            disabled={Boolean(editingType)}
            value={typeCode}
            onChange={(e) => setTypeCode(e.currentTarget.value)}
            required
          />
          <TextInput label="Name" value={typeName} onChange={(e) => setTypeName(e.currentTarget.value)} required />
          <Group grow>
            <NumberInput label="Days / Year" min={0} max={365} value={daysPerYear} onChange={(v) => setDaysPerYear(Number(v) || 0)} />
            <NumberInput label="Max Carry Forward" min={0} max={60} value={carryForwardMax} onChange={(v) => setCarryForwardMax(Number(v) || 0)} />
          </Group>
          <Select
            label="Accrual Schedule"
            value={accrualType}
            onChange={(v) => setAccrualType((v as LeaveTypeItem['accrualType']) || 'MONTHLY')}
            data={['YEARLY', 'MONTHLY']}
          />
          <Group gap="lg">
            <Switch label="Paid Leave" checked={isPaid} onChange={(e) => setIsPaid(e.currentTarget.checked)} />
            <Switch label="Unlimited" checked={isUnlimited} onChange={(e) => setIsUnlimited(e.currentTarget.checked)} />
            <Switch label="Half-days allowed" checked={allowHalfDays} onChange={(e) => setAllowHalfDays(e.currentTarget.checked)} />
            <Switch label="Prorate joiners" checked={prorate} onChange={(e) => setProrate(e.currentTarget.checked)} />
          </Group>
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setTypeModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={saveTypeMutation.isPending} disabled={!typeName.trim() || !typeCode.trim()} onClick={() => saveTypeMutation.mutate()}>
              Save Policy
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={adjOpen} onClose={() => setAdjOpen(false)} title="Adjust Leave Balance" centered>
        <Stack gap="md">
          <Select
            label="Employee"
            searchable
            value={adjEmpId}
            onChange={setAdjEmpId}
            data={(employeesResp?.data || []).map((e) => ({
              value: e._id,
              label: `${e.employeeCode} — ${e.fullName}`,
            }))}
            required
          />
          <Select
            label="Leave Type"
            value={adjTypeId}
            onChange={setAdjTypeId}
            data={types.filter((t) => !t.isArchived).map((t) => ({ value: t._id, label: t.name }))}
            required
          />
          <NumberInput label="Delta Days (+ to grant, - to deduct)" step={0.5} value={adjDelta} onChange={(v) => setAdjDelta(Number(v) || 0)} />
          <Textarea label="Adjustment Reason" value={adjReason} onChange={(e) => setAdjReason(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setAdjOpen(false)}>
              Cancel
            </Button>
            <Button loading={adjustMutation.isPending} disabled={!adjEmpId || !adjTypeId || !adjReason.trim()} onClick={() => adjustMutation.mutate()}>
              Apply Adjustment
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
