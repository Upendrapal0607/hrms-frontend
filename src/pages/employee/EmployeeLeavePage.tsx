import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CalendarOff, Plus, XCircle } from 'lucide-react';
import { holidaysApi, leaveApi } from '@/api/time.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export function EmployeeLeavePage() {
  const queryClient = useQueryClient();
  const [year, setYear] = useState(2026);
  const [applyOpen, setApplyOpen] = useState(false);

  const [leaveTypeId, setLeaveTypeId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [durationType, setDurationType] = useState<'FULL_DAY' | 'FIRST_HALF' | 'SECOND_HALF'>('FULL_DAY');
  const [reason, setReason] = useState('');

  const { data } = useQuery({
    queryKey: ['my-leave', year],
    queryFn: () => leaveApi.getMy(year),
  });

  const { data: holidays = [] } = useQuery({
    queryKey: ['holidays'],
    queryFn: holidaysApi.list,
  });

  const { data: leaveTypes = [] } = useQuery({
    queryKey: ['leave-types-active'],
    queryFn: () => leaveApi.listTypes(false),
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      leaveApi.apply({
        leaveTypeId: leaveTypeId!,
        startDate,
        endDate: durationType === 'FULL_DAY' ? endDate : startDate,
        durationType,
        reason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leave'] });
      notifications.show({ title: 'Leave submitted', message: 'Sent to your manager/HR for approval.', color: 'teal' });
      setApplyOpen(false);
      setReason('');
    },
    onError: (err: Error) => notifications.show({ title: 'Could not submit leave', message: err.message, color: 'red' }),
  });

  const cancelMutation = useMutation({
    mutationFn: leaveApi.cancelRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leave'] });
      notifications.show({ title: 'Cancelled', message: 'Leave request cancelled and balance restored.', color: 'gray' });
    },
    onError: (err: Error) => notifications.show({ title: 'Cancel failed', message: err.message, color: 'red' }),
  });

  const balances = data?.balances || [];
  const requests = data?.requests || [];

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Leave & Time Off"
        subtitle="Check leave balances, apply for upcoming time off, and view company holidays."
        actions={
          <Group gap="sm">
            <Select w={110} value={String(year)} onChange={(v) => v && setYear(Number(v))} data={['2025', '2026', '2027']} />
            <Button leftSection={<Plus size={16} />} onClick={() => setApplyOpen(true)}>
              Apply for Leave
            </Button>
          </Group>
        }
      />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
        {balances.map((b) => {
          const total = Math.max(1, b.accrued + b.carriedIn + b.adjusted);
          const pct = b.leaveType?.isUnlimited ? 0 : Math.min(100, Math.round(((b.taken + b.pending) / total) * 100));
          return (
            <Card key={b._id} withBorder radius="md" p="md">
              <Group justify="space-between" mb={6}>
                <Text fw={600} size="sm">
                  {b.leaveType?.name || b.leaveTypeName || 'Leave'}
                </Text>
                <Badge variant="light" color="indigo">
                  {b.leaveType?.isUnlimited ? 'Unlimited' : `${b.available} left`}
                </Badge>
              </Group>
              <Progress value={pct} size="sm" radius="xl" color={pct > 85 ? 'amber' : 'indigo'} mb="xs" />
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Taken: {b.taken} · Pending: {b.pending}
                </Text>
                <Text size="xs" c="dimmed">
                  Quota: {b.leaveType?.isUnlimited ? '∞' : b.accrued + b.carriedIn + b.adjusted}
                </Text>
              </Group>
            </Card>
          );
        })}
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, lg: 3 }} spacing="md">
        <Card withBorder radius="md" p="md" style={{ gridColumn: 'span 2' }}>
          <Group justify="space-between" mb="sm">
            <Text fw={600}>My Leave Requests ({year})</Text>
            <CalendarOff size={16} />
          </Group>
          {requests.length === 0 ? (
            <EmptyState
              icon={<CalendarOff size={22} />}
              title="No leave history"
              description="Need a break? Click Apply for Leave to submit your first request."
            />
          ) : (
            <Table.ScrollContainer minWidth={560}>
              <Table verticalSpacing="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Type</Table.Th>
                    <Table.Th>Dates</Table.Th>
                    <Table.Th>Days</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th style={{ textAlign: 'right' }}>Action</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {requests.map((r) => (
                    <Table.Tr key={r._id}>
                      <Table.Td fw={500}>{r.leaveTypeName}</Table.Td>
                      <Table.Td>
                        {r.startDate} → {r.endDate}
                      </Table.Td>
                      <Table.Td>{r.totalDays}</Table.Td>
                      <Table.Td>
                        <StatusBadge status={r.status} />
                      </Table.Td>
                      <Table.Td style={{ textAlign: 'right' }}>
                        {['PENDING', 'APPROVED'].includes(r.status) && (
                          <Button
                            size="xs"
                            color="red"
                            variant="subtle"
                            leftSection={<XCircle size={14} />}
                            loading={cancelMutation.isPending}
                            onClick={() => cancelMutation.mutate(r._id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Card>

        <Card withBorder radius="md" p="md">
          <Group justify="space-between" mb="sm">
            <Text fw={600}>Upcoming Holidays</Text>
            <Calendar size={16} />
          </Group>
          <Stack gap="xs">
            {holidays.length === 0 ? (
              <Text size="sm" c="dimmed">
                No holidays published yet.
              </Text>
            ) : (
              holidays.slice(0, 8).map((h) => (
                <Group key={h._id} justify="space-between" py={4} style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}>
                  <div>
                    <Text size="sm" fw={500}>
                      {h.name}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {h.holidayDate}
                    </Text>
                  </div>
                  <Badge size="xs" variant="light">
                    {h.type}
                  </Badge>
                </Group>
              ))
            )}
          </Stack>
        </Card>
      </SimpleGrid>

      <Modal opened={applyOpen} onClose={() => setApplyOpen(false)} title="Apply for Leave" centered>
        <Stack gap="md">
          <Select
            label="Leave Type"
            placeholder="Select leave category"
            value={leaveTypeId}
            onChange={setLeaveTypeId}
            data={leaveTypes.map((t) => ({
              value: t._id,
              label: `${t.name} ${t.isPaid ? '(Paid)' : '(Unpaid)'}`,
            }))}
            required
          />
          <Select
            label="Duration"
            value={durationType}
            onChange={(v) => setDurationType((v as 'FULL_DAY' | 'FIRST_HALF' | 'SECOND_HALF') || 'FULL_DAY')}
            data={[
              { value: 'FULL_DAY', label: 'Full Day(s)' },
              { value: 'FIRST_HALF', label: 'First Half (Morning)' },
              { value: 'SECOND_HALF', label: 'Second Half (Afternoon)' },
            ]}
          />
          <Group grow>
            <TextInput label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.currentTarget.value)} required />
            {durationType === 'FULL_DAY' && (
              <TextInput label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.currentTarget.value)} required />
            )}
          </Group>
          <Textarea
            label="Reason"
            placeholder="Family travel / Medical rest..."
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button loading={applyMutation.isPending} disabled={!leaveTypeId || reason.trim().length < 2} onClick={() => applyMutation.mutate()}>
              Submit Request
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
