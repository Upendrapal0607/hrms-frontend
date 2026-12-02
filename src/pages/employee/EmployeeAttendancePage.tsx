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
  Table,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Calendar, CalendarOff, Clock, LogIn, LogOut, Timer, Wrench } from 'lucide-react';
import { attendanceApi } from '@/api/time.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';

export function EmployeeAttendancePage() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const [corrOpen, setCorrOpen] = useState(false);
  const [corrDate, setCorrDate] = useState(new Date().toISOString().slice(0, 10));
  const [corrIn, setCorrIn] = useState('09:30');
  const [corrOut, setCorrOut] = useState('18:30');
  const [issueType, setIssueType] = useState<'CLOCK_IN' | 'CLOCK_OUT' | 'BOTH'>('BOTH');
  const [corrReason, setCorrReason] = useState('');

  const { data } = useQuery({
    queryKey: ['my-attendance', month],
    queryFn: () => attendanceApi.getMy(month),
  });

  const clockInMutation = useMutation({
    mutationFn: attendanceApi.clockIn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
      notifications.show({ title: 'Clocked In', message: 'Your shift has started. Have a great day!', color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Clock-in failed', message: err.message, color: 'red' }),
  });

  const clockOutMutation = useMutation({
    mutationFn: attendanceApi.clockOut,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
      notifications.show({ title: 'Clocked Out', message: 'Logged your work hours for today.', color: 'indigo' });
    },
    onError: (err: Error) => notifications.show({ title: 'Clock-out failed', message: err.message, color: 'red' }),
  });

  const corrMutation = useMutation({
    mutationFn: () =>
      attendanceApi.requestCorrection({
        attendanceDate: corrDate,
        issueType,
        requestedClockIn: corrIn || null,
        requestedClockOut: corrOut || null,
        reason: corrReason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
      notifications.show({ title: 'Correction requested', message: 'Sent to HR/manager for approval.', color: 'teal' });
      setCorrOpen(false);
      setCorrReason('');
    },
    onError: (err: Error) => notifications.show({ title: 'Request failed', message: err.message, color: 'red' }),
  });

  const today = data?.todayRecord;
  const records = data?.records || [];
  const isClockedIn = Boolean(today?.clockIn && !today?.clockOut);
  const isDoneToday = Boolean(today?.clockIn && today?.clockOut);

  const presentDays = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const lateDays = records.filter((r) => r.status === 'LATE').length;
  const totalWorkMinutes = records.reduce((s, r) => s + (r.workedMinutes || 0), 0);
  const halfOrLeaveDays = records.filter((r) => r.status === 'HALF_DAY' || r.status === 'ON_LEAVE').length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Attendance"
        subtitle="Clock in and out daily, monitor monthly hours, and request punch corrections."
        actions={
          <Group gap="sm">
            <TextInput
              type="month"
              value={month}
              onChange={(e) => setMonth(e.currentTarget.value)}
              leftSection={<Calendar size={15} />}
            />
            <Button variant="light" leftSection={<Wrench size={15} />} onClick={() => setCorrOpen(true)}>
              Request Correction
            </Button>
          </Group>
        }
      />

      <Card withBorder radius="md" p="lg">
        <Group justify="space-between" wrap="wrap">
          <Stack gap={4}>
            <Group gap="xs">
              <Text fw={700} size="lg">
                Today&apos;s Shift
              </Text>
              {today ? <StatusBadge status={today.status} /> : <Badge color="gray">Not Clocked In</Badge>}
            </Group>
            <Text size="sm" c="dimmed">
              {today?.clockIn
                ? `Checked in at ${new Date(today.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : 'Ready when you are — click Clock In to record your start time.'}
              {today?.clockOut
                ? ` · Checked out at ${new Date(today.clockOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </Text>
          </Stack>

          <Group gap="sm">
            {!today?.clockIn && (
              <Button
                size="md"
                color="teal"
                leftSection={<LogIn size={18} />}
                loading={clockInMutation.isPending}
                onClick={() => clockInMutation.mutate()}
              >
                Clock In
              </Button>
            )}
            {isClockedIn && (
              <Button
                size="md"
                color="indigo"
                leftSection={<LogOut size={18} />}
                loading={clockOutMutation.isPending}
                onClick={() => clockOutMutation.mutate()}
              >
                Clock Out
              </Button>
            )}
            {isDoneToday && (
              <Badge size="lg" color="teal" variant="light">
                Completed ({Math.floor((today?.workedMinutes || 0) / 60)}h {(today?.workedMinutes || 0) % 60}m)
              </Badge>
            )}
          </Group>
        </Group>
      </Card>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Present Days" value={presentDays} color="teal" icon={<Clock size={18} />} />
        <StatsCard
          label="Worked Hours"
          value={`${Math.floor(totalWorkMinutes / 60)}h ${totalWorkMinutes % 60}m`}
          color="indigo"
          icon={<Timer size={18} />}
        />
        <StatsCard label="Late Arrivals" value={lateDays} color="amber" icon={<AlertTriangle size={18} />} />
        <StatsCard label="Leave / Half Days" value={halfOrLeaveDays} icon={<CalendarOff size={18} />} />
      </SimpleGrid>

      <Card withBorder radius="md" p="md">
        <Text fw={600} mb="sm">
          Monthly Attendance Log ({month})
        </Text>
        {records.length === 0 ? (
          <EmptyState icon={<Clock size={22} />} title="No logs recorded yet" description="Clock in to begin tracking attendance this month." />
        ) : (
          <Table.ScrollContainer minWidth={600}>
            <Table verticalSpacing="xs" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Clock-in</Table.Th>
                  <Table.Th>Clock-out</Table.Th>
                  <Table.Th>Total Hours</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {records.map((r) => (
                  <Table.Tr key={r._id}>
                    <Table.Td fw={500}>{r.attendanceDate}</Table.Td>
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
      </Card>

      {(data?.corrections || []).length > 0 && (
        <Card withBorder radius="md" p="md">
          <Text fw={600} mb="sm">
            My Correction Requests
          </Text>
          <Table verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Date</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Reason</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(data?.corrections || []).map((c) => (
                <Table.Tr key={c._id}>
                  <Table.Td>{c.attendanceDate}</Table.Td>
                  <Table.Td>{c.issueType}</Table.Td>
                  <Table.Td>{c.reason}</Table.Td>
                  <Table.Td>
                    <StatusBadge status={c.status} />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Card>
      )}

      <Modal opened={corrOpen} onClose={() => setCorrOpen(false)} title="Request Attendance Correction" centered>
        <Stack gap="md">
          <TextInput label="Date" type="date" value={corrDate} onChange={(e) => setCorrDate(e.currentTarget.value)} required />
          <Select
            label="Issue Type"
            value={issueType}
            onChange={(v) => setIssueType((v as 'CLOCK_IN' | 'CLOCK_OUT' | 'BOTH') || 'BOTH')}
            data={[
              { value: 'BOTH', label: 'Fix Both Clock-In & Clock-Out' },
              { value: 'CLOCK_IN', label: 'Missed / Incorrect Clock-In' },
              { value: 'CLOCK_OUT', label: 'Missed / Incorrect Clock-Out' },
            ]}
          />
          <Group grow>
            <TextInput label="Clock-in (HH:mm)" value={corrIn} onChange={(e) => setCorrIn(e.currentTarget.value)} />
            <TextInput label="Clock-out (HH:mm)" value={corrOut} onChange={(e) => setCorrOut(e.currentTarget.value)} />
          </Group>
          <Textarea
            label="Reason"
            placeholder="Missed punch while visiting client site..."
            value={corrReason}
            onChange={(e) => setCorrReason(e.currentTarget.value)}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setCorrOpen(false)}>
              Cancel
            </Button>
            <Button loading={corrMutation.isPending} disabled={corrReason.trim().length < 2} onClick={() => corrMutation.mutate()}>
              Submit Request
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
