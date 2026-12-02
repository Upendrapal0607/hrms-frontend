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
  Slider,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Plus, Target, TrendingUp } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { GoalItem, performanceApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export function GoalsHub({ portal }: { portal: 'admin' | 'employee' }) {
  const { user } = useAuth();
  const canManageTeam = portal === 'admin' || Boolean(user?.isManager);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<string | null>('goals');

  // Create goal
  const [goalOpen, setGoalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [metricTarget, setMetricTarget] = useState('100%');
  const [dueDate, setDueDate] = useState('2026-06-30');
  const [targetEmpId, setTargetEmpId] = useState<string | null>(null);

  // Check-in modal
  const [checkGoal, setCheckGoal] = useState<GoalItem | null>(null);
  const [progressVal, setProgressVal] = useState(50);
  const [checkNote, setCheckNote] = useState('');
  const [goalStatus, setGoalStatus] = useState<GoalItem['status']>('ON_TRACK');

  // 1:1 modal
  const [oneOpen, setOneOpen] = useState(false);
  const [oneEmpId, setOneEmpId] = useState<string | null>(null);
  const [oneDate, setOneDate] = useState(new Date().toISOString().slice(0, 10));
  const [agenda, setAgenda] = useState('');
  const [notes, setNotes] = useState('');

  const { data: goals = [] } = useQuery({
    queryKey: ['perf-goals'],
    queryFn: () => performanceApi.listGoals(),
  });

  const { data: oneOnOnes = [] } = useQuery({
    queryKey: ['perf-one-on-ones'],
    queryFn: performanceApi.listOneOnOnes,
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-perf'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
    enabled: canManageTeam,
  });

  const createGoalMutation = useMutation({
    mutationFn: () =>
      performanceApi.createGoal({
        title,
        description: desc,
        metricTarget,
        dueDate,
        employeeId: targetEmpId || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-goals'] });
      notifications.show({ title: 'Goal created', message: 'Added to OKR tracker.', color: 'teal' });
      setGoalOpen(false);
      setTitle('');
      setDesc('');
    },
  });

  const checkInMutation = useMutation({
    mutationFn: () =>
      performanceApi.checkIn(checkGoal!._id, {
        note: checkNote,
        progressPercent: progressVal,
        status: goalStatus,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-goals'] });
      notifications.show({ title: 'Progress updated', message: 'Check-in saved.', color: 'teal' });
      setCheckGoal(null);
      setCheckNote('');
    },
  });

  const createOneMutation = useMutation({
    mutationFn: () =>
      performanceApi.createOneOnOne({
        employeeId: oneEmpId!,
        meetingDate: oneDate,
        agenda,
        notes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-one-on-ones'] });
      notifications.show({ title: '1:1 logged', message: 'Meeting notes saved.', color: 'teal' });
      setOneOpen(false);
      setAgenda('');
      setNotes('');
    },
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Goals, OKRs & 1:1 Check-ins"
        subtitle="Track measurable goals, log progress check-ins, and document 1:1 coaching conversations."
        actions={
          <Group gap="sm">
            {canManageTeam && (
              <Button variant="light" leftSection={<Calendar size={15} />} onClick={() => setOneOpen(true)}>
                Log 1:1 Meeting
              </Button>
            )}
            <Button leftSection={<Plus size={15} />} onClick={() => setGoalOpen(true)}>
              New Goal
            </Button>
          </Group>
        }
      />

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="goals">Goals ({goals.length})</Tabs.Tab>
          <Tabs.Tab value="oneOnOnes">1:1 Meetings ({oneOnOnes.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="goals">
          {goals.length === 0 ? (
            <EmptyState icon={<Target size={22} />} title="No goals created yet" description="Set quarterly objectives to track progress." />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {goals.map((g) => (
                <Card key={g._id} withBorder radius="md" p="lg">
                  <Group justify="space-between" mb="xs">
                    <Badge variant="light" color="indigo">
                      {g.employeeName} · Due {g.dueDate}
                    </Badge>
                    <StatusBadge status={g.status} />
                  </Group>
                  <Text fw={700} size="md" mb={4}>
                    {g.title}
                  </Text>
                  <Text size="sm" c="dimmed" mb="md">
                    {g.description || `Target: ${g.metricTarget}`}
                  </Text>
                  <Progress
                    value={g.progressPercent}
                    size="md"
                    radius="xl"
                    color={g.status === 'AT_RISK' ? 'amber' : 'teal'}
                    mb="xs"
                  />
                  <Group justify="space-between">
                    <Text size="xs" c="dimmed">
                      Progress: <strong>{g.progressPercent}%</strong> ({g.checkIns.length} check-in(s))
                    </Text>
                    <Button
                      size="xs"
                      variant="light"
                      leftSection={<TrendingUp size={13} />}
                      onClick={() => {
                        setCheckGoal(g);
                        setProgressVal(g.progressPercent);
                        setGoalStatus(g.status);
                      }}
                    >
                      Check In
                    </Button>
                  </Group>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="oneOnOnes">
          {oneOnOnes.length === 0 ? (
            <EmptyState icon={<Calendar size={22} />} title="No 1:1 notes yet" description="Regular 1:1 notes build strong manager-report alignment." />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {oneOnOnes.map((m) => (
                <Card key={m._id} withBorder radius="md" p="lg">
                  <Group justify="space-between" mb="xs">
                    <Text fw={700} size="sm">
                      {m.managerName} ↔ {m.employeeName}
                    </Text>
                    <Badge variant="outline" size="xs">
                      {m.meetingDate}
                    </Badge>
                  </Group>
                  <Text fw={600} size="sm" mb={4}>
                    {m.agenda}
                  </Text>
                  <Text size="sm" c="dimmed" style={{ whiteSpace: 'pre-wrap' }}>
                    {m.notes || 'No notes recorded.'}
                  </Text>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal opened={goalOpen} onClose={() => setGoalOpen(false)} title="Create Goal / OKR" centered>
        <Stack gap="sm">
          {canManageTeam && (
            <Select
              label="Owner (blank = self)"
              searchable
              clearable
              value={targetEmpId}
              onChange={setTargetEmpId}
              data={(employeesResp?.data || []).map((e) => ({ value: e._id, label: e.fullName }))}
            />
          )}
          <TextInput label="Goal Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required />
          <Textarea label="Description" value={desc} onChange={(e) => setDesc(e.currentTarget.value)} />
          <Group grow>
            <TextInput label="Metric Target" value={metricTarget} onChange={(e) => setMetricTarget(e.currentTarget.value)} />
            <TextInput label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.currentTarget.value)} />
          </Group>
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setGoalOpen(false)}>
              Cancel
            </Button>
            <Button loading={createGoalMutation.isPending} disabled={!title.trim()} onClick={() => createGoalMutation.mutate()}>
              Create Goal
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={Boolean(checkGoal)} onClose={() => setCheckGoal(null)} title={`Check-In: ${checkGoal?.title || ''}`} centered>
        <Stack gap="md">
          <div>
            <Text size="sm" fw={600} mb="xs">
              Completion: {progressVal}%
            </Text>
            <Slider value={progressVal} onChange={setProgressVal} min={0} max={100} step={5} />
          </div>
          <Select label="Health Status" value={goalStatus} onChange={(v) => setGoalStatus((v as GoalItem['status']) || 'ON_TRACK')} data={['ON_TRACK', 'AT_RISK', 'COMPLETED', 'CANCELLED']} />
          <Textarea label="Update Note" value={checkNote} onChange={(e) => setCheckNote(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setCheckGoal(null)}>
              Cancel
            </Button>
            <Button loading={checkInMutation.isPending} disabled={checkNote.trim().length < 2} onClick={() => checkInMutation.mutate()}>
              Save Progress
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={oneOpen} onClose={() => setOneOpen(false)} title="Log 1:1 Meeting" centered>
        <Stack gap="sm">
          <Select
            label="Team Member"
            searchable
            value={oneEmpId}
            onChange={setOneEmpId}
            data={(employeesResp?.data || []).map((e) => ({ value: e._id, label: e.fullName }))}
            required
          />
          <TextInput label="Meeting Date" type="date" value={oneDate} onChange={(e) => setOneDate(e.currentTarget.value)} required />
          <TextInput label="Agenda" value={agenda} onChange={(e) => setAgenda(e.currentTarget.value)} required />
          <Textarea label="Notes & Action Items" minRows={3} value={notes} onChange={(e) => setNotes(e.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setOneOpen(false)}>
              Cancel
            </Button>
            <Button loading={createOneMutation.isPending} disabled={!oneEmpId || !agenda.trim()} onClick={() => createOneMutation.mutate()}>
              Save 1:1 Note
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
