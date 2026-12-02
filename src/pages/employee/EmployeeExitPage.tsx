import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Download, LogOut } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { exitsApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export function EmployeeExitPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [proposedLwd, setProposedLwd] = useState('2026-06-30');
  const [reason, setReason] = useState('');

  const { data: myExit } = useQuery({
    queryKey: ['my-exit'],
    queryFn: exitsApi.getMy,
  });

  const resignMutation = useMutation({
    mutationFn: () => exitsApi.resign({ proposedLwd, reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-exit'] });
      notifications.show({ title: 'Resignation submitted', message: 'HR will review and confirm your last working day.', color: 'indigo' });
      setOpen(false);
      setReason('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Exit & Offboarding"
        subtitle="Submit resignation notice, track department clearances, and download your F&F statement."
        actions={
          !myExit ? (
            <Button color="red" variant="light" leftSection={<LogOut size={15} />} onClick={() => setOpen(true)}>
              Submit Resignation
            </Button>
          ) : null
        }
      />

      {!myExit ? (
        <EmptyState
          icon={<LogOut size={22} />}
          title="No active exit request"
          description="If you are planning a transition, you can formally initiate your notice period above."
        />
      ) : (
        <Stack gap="md">
          <Card withBorder radius="md" p="lg">
            <Group justify="space-between" mb="sm">
              <div>
                <Text fw={700} size="lg">
                  {myExit.exitType} Notice
                </Text>
                <Text size="sm" c="dimmed">
                  Submitted: {myExit.resignationDate} · Last Working Day: <strong>{myExit.lastWorkingDay}</strong>
                </Text>
              </div>
              <StatusBadge status={myExit.status} />
            </Group>
            <Divider my="sm" />
            <Text fw={600} size="sm" mb="xs">
              Clearance Checklist
            </Text>
            <Stack gap="xs">
              {myExit.clearanceChecklist.map((c, idx) => (
                <Group key={idx} justify="space-between" py={4} style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}>
                  <Group gap="xs">
                    {c.cleared ? <CheckCircle2 size={16} color="var(--mantine-color-teal-6)" /> : <Clock size={16} color="var(--mantine-color-amber-6)" />}
                    <Badge size="xs" variant="light">
                      {c.department}
                    </Badge>
                    <Text size="sm">{c.item}</Text>
                  </Group>
                  <Badge size="xs" color={c.cleared ? 'teal' : 'amber'}>
                    {c.cleared ? 'Cleared' : 'Pending'}
                  </Badge>
                </Group>
              ))}
            </Stack>
          </Card>

          {myExit.settlement && (
            <Alert color="teal" title="Full & Final Settlement Finalized">
              <Group justify="space-between">
                <Text size="sm">
                  Net F&F Payout: <strong>{myExit.settlement.netSettlementAmount.toFixed(2)}</strong>
                </Text>
                <Button
                  size="xs"
                  color="teal"
                  leftSection={<Download size={14} />}
                  onClick={() => filesApi.triggerDownload(`/exits/${myExit._id}/settlement-pdf`, `fnf-${myExit.employeeCode}.pdf`)}
                >
                  Download F&F PDF
                </Button>
              </Group>
            </Alert>
          )}
        </Stack>
      )}

      <Modal opened={open} onClose={() => setOpen(false)} title="Submit Resignation Notice" centered>
        <Stack gap="md">
          <TextInput label="Proposed Last Working Day" type="date" value={proposedLwd} onChange={(e) => setProposedLwd(e.currentTarget.value)} required />
          <Textarea label="Reason / Transition Notes" minRows={3} value={reason} onChange={(e) => setReason(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button color="red" loading={resignMutation.isPending} disabled={reason.trim().length < 4} onClick={() => resignMutation.mutate()}>
              Confirm Submission
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
