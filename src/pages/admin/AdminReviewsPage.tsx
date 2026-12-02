import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, Play, Plus, Sliders } from 'lucide-react';
import { PerformanceReviewItem, performanceApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export function AdminReviewsPage() {
  const queryClient = useQueryClient();

  // Cycle modal
  const [cycleOpen, setCycleOpen] = useState(false);
  const [name, setName] = useState('');
  const [period, setPeriod] = useState('2026-H2');
  const [selfDl, setSelfDl] = useState('2026-12-10');
  const [mgrDl, setMgrDl] = useState('2026-12-20');

  // Manager / calibration modal
  const [activeReview, setActiveReview] = useState<PerformanceReviewItem | null>(null);
  const [summary, setSummary] = useState('');
  const [rating, setRating] = useState(4);

  const { data: cycles = [] } = useQuery({
    queryKey: ['perf-cycles'],
    queryFn: performanceApi.listCycles,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['perf-reviews'],
    queryFn: performanceApi.listReviews,
  });

  const createCycleMutation = useMutation({
    mutationFn: () =>
      performanceApi.createCycle({
        name,
        periodLabel: period,
        selfReviewDeadline: selfDl,
        managerReviewDeadline: mgrDl,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-cycles'] });
      notifications.show({ title: 'Review cycle created', message: 'Click Launch to initialize employee forms.', color: 'teal' });
      setCycleOpen(false);
      setName('');
    },
  });

  const launchMutation = useMutation({
    mutationFn: performanceApi.launchCycle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-cycles'] });
      queryClient.invalidateQueries({ queryKey: ['perf-reviews'] });
      notifications.show({ title: 'Cycle launched', message: 'Review packets generated for active employees.', color: 'teal' });
    },
  });

  const saveReviewMutation = useMutation({
    mutationFn: () => {
      if (activeReview?.stage === 'CALIBRATION') {
        return performanceApi.calibrate(activeReview._id, rating);
      }
      return performanceApi.submitManager(activeReview!._id, { summary, rating });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-reviews'] });
      notifications.show({ title: 'Saved', message: 'Review evaluation updated.', color: 'teal' });
      setActiveReview(null);
    },
  });

  const releaseMutation = useMutation({
    mutationFn: performanceApi.release,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-reviews'] });
      notifications.show({ title: 'Released', message: 'Final rating shared with employee.', color: 'teal' });
    },
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Performance Cycles & Calibration"
        subtitle="Launch organization-wide appraisal cycles, calibrate ratings, and release final scorecards."
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => setCycleOpen(true)}>
            Create Review Cycle
          </Button>
        }
      />

      <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
        {cycles.map((c) => (
          <Card key={c._id} withBorder radius="md" p="md">
            <Group justify="space-between" mb="xs">
              <Badge variant="light" color="indigo">
                {c.periodLabel}
              </Badge>
              <StatusBadge status={c.status} />
            </Group>
            <Text fw={700} size="sm" mb={4}>
              {c.name}
            </Text>
            <Text size="xs" c="dimmed" mb="md">
              Self due: {c.selfReviewDeadline} · Manager due: {c.managerReviewDeadline}
            </Text>
            {c.status === 'DRAFT' && (
              <Button
                size="xs"
                fullWidth
                leftSection={<Play size={13} />}
                loading={launchMutation.isPending}
                onClick={() => launchMutation.mutate(c._id)}
              >
                Launch Cycle
              </Button>
            )}
          </Card>
        ))}
      </SimpleGrid>

      {reviews.length === 0 ? (
        <EmptyState icon={<Award size={22} />} title="No review records yet" description="Create and launch a review cycle above." />
      ) : (
        <Table.ScrollContainer minWidth={760}>
          <Table verticalSpacing="sm" highlightOnHover withTableBorder>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Employee</Table.Th>
                <Table.Th>Cycle</Table.Th>
                <Table.Th>Stage</Table.Th>
                <Table.Th>Self</Table.Th>
                <Table.Th>Manager</Table.Th>
                <Table.Th>Calibrated</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {reviews.map((r) => (
                <Table.Tr key={r._id}>
                  <Table.Td>
                    <Text fw={600} size="sm">
                      {r.employeeName}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {r.department}
                    </Text>
                  </Table.Td>
                  <Table.Td>{r.cycleName}</Table.Td>
                  <Table.Td>
                    <StatusBadge status={r.stage} />
                  </Table.Td>
                  <Table.Td>{r.selfRating ? `${r.selfRating}/5` : '—'}</Table.Td>
                  <Table.Td>{r.managerRating ? `${r.managerRating}/5` : '—'}</Table.Td>
                  <Table.Td fw={700}>{r.calibratedRating ? `${r.calibratedRating}/5` : '—'}</Table.Td>
                  <Table.Td style={{ textAlign: 'right' }}>
                    <Group gap="xs" justify="flex-end">
                      {r.stage !== 'RELEASED' && (
                        <Button
                          size="xs"
                          variant="light"
                          leftSection={<Sliders size={13} />}
                          onClick={() => {
                            setActiveReview(r);
                            setSummary(r.managerSummary || '');
                            setRating(r.calibratedRating || r.managerRating || 4);
                          }}
                        >
                          {r.stage === 'CALIBRATION' ? 'Calibrate' : 'Evaluate'}
                        </Button>
                      )}
                      {r.stage === 'CALIBRATION' && (
                        <Button
                          size="xs"
                          color="teal"
                          leftSection={<CheckCircle2 size={13} />}
                          onClick={() => releaseMutation.mutate(r._id)}
                        >
                          Release
                        </Button>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      <Modal opened={cycleOpen} onClose={() => setCycleOpen(false)} title="Create Review Cycle" centered>
        <Stack gap="sm">
          <TextInput label="Cycle Name" placeholder="Annual Performance Review 2026" value={name} onChange={(e) => setName(e.currentTarget.value)} required />
          <TextInput label="Period Label" value={period} onChange={(e) => setPeriod(e.currentTarget.value)} required />
          <Group grow>
            <TextInput label="Self Review Deadline" type="date" value={selfDl} onChange={(e) => setSelfDl(e.currentTarget.value)} />
            <TextInput label="Manager Deadline" type="date" value={mgrDl} onChange={(e) => setMgrDl(e.currentTarget.value)} />
          </Group>
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setCycleOpen(false)}>
              Cancel
            </Button>
            <Button loading={createCycleMutation.isPending} disabled={!name.trim()} onClick={() => createCycleMutation.mutate()}>
              Create Cycle
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={Boolean(activeReview)}
        onClose={() => setActiveReview(null)}
        title={`Evaluate / Calibrate — ${activeReview?.employeeName || ''}`}
        centered
      >
        <Stack gap="md">
          {activeReview?.selfSummary && (
            <Card withBorder p="sm">
              <Text size="xs" fw={600} mb={4}>
                Employee Self-Review ({activeReview.selfRating}/5)
              </Text>
              <Text size="sm">{activeReview.selfSummary}</Text>
            </Card>
          )}
          <NumberInput label="Rating (1 to 5)" min={1} max={5} step={0.5} value={rating} onChange={(v) => setRating(Number(v) || 3)} />
          {activeReview?.stage !== 'CALIBRATION' && (
            <Textarea label="Manager Evaluation" minRows={3} value={summary} onChange={(e) => setSummary(e.currentTarget.value)} required />
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setActiveReview(null)}>
              Cancel
            </Button>
            <Button loading={saveReviewMutation.isPending} onClick={() => saveReviewMutation.mutate()}>
              Save Evaluation
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
