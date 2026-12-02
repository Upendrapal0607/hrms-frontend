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
  Tabs,
  Text,
  Textarea,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, MessageCircle, Send } from 'lucide-react';
import { PerformanceReviewItem, performanceApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export function EmployeeReviewsPage({ defaultTab = 'my' }: { defaultTab?: 'my' | 'peer' }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string | null>(defaultTab);

  const [activeReview, setActiveReview] = useState<PerformanceReviewItem | null>(null);
  const [mode, setMode] = useState<'SELF' | 'PEER'>('SELF');
  const [summary, setSummary] = useState('');
  const [rating, setRating] = useState(4);

  const { data: reviews = [] } = useQuery({
    queryKey: ['perf-reviews'],
    queryFn: performanceApi.listReviews,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      mode === 'SELF'
        ? performanceApi.submitSelf(activeReview!._id, { summary, rating })
        : performanceApi.submitPeer(activeReview!._id, { summary, rating }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perf-reviews'] });
      notifications.show({ title: 'Submitted', message: 'Review feedback recorded.', color: 'teal' });
      setActiveReview(null);
      setSummary('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const myReviews = reviews.filter((r) => r.employeeCode === user?.employeeCode);
  const peerCandidates = reviews.filter((r) => r.employeeCode !== user?.employeeCode && r.stage !== 'RELEASED');

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Reviews & Peer Feedback"
        subtitle="Complete self-evaluations, view released appraisal ratings, and submit constructive peer input."
      />

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="my">My Reviews ({myReviews.length})</Tabs.Tab>
          <Tabs.Tab value="peer">Peer Feedback ({peerCandidates.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="my">
          {myReviews.length === 0 ? (
            <EmptyState icon={<Award size={22} />} title="No active review cycles" description="Your assigned review packets appear here once HR launches a cycle." />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {myReviews.map((r) => (
                <Card key={r._id} withBorder radius="md" p="lg">
                  <Group justify="space-between" mb="xs">
                    <Badge variant="light" color="indigo">
                      {r.cycleName}
                    </Badge>
                    <StatusBadge status={r.stage} />
                  </Group>
                  {r.stage === 'RELEASED' && (
                    <Card withBorder p="sm" mb="sm">
                      <Text size="xs" c="dimmed">
                        Final Released Rating
                      </Text>
                      <Text fw={800} size="lg" c="teal">
                        {r.calibratedRating || r.managerRating || 'N/A'} / 5
                      </Text>
                      {r.managerSummary && (
                        <Text size="sm" mt={4}>
                          {r.managerSummary}
                        </Text>
                      )}
                    </Card>
                  )}
                  {r.selfSummary ? (
                    <Text size="sm" c="dimmed" mb="md">
                      Self Rating: <strong>{r.selfRating}/5</strong> — {r.selfSummary}
                    </Text>
                  ) : (
                    <Button
                      fullWidth
                      leftSection={<Send size={14} />}
                      onClick={() => {
                        setActiveReview(r);
                        setMode('SELF');
                        setSummary('');
                        setRating(4);
                      }}
                    >
                      Complete Self-Review
                    </Button>
                  )}
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="peer">
          {peerCandidates.length === 0 ? (
            <EmptyState icon={<MessageCircle size={22} />} title="No peer review nominations right now" description="Active colleague review packets appear here." />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {peerCandidates.map((r) => (
                <Card key={r._id} withBorder radius="md" p="lg">
                  <Group justify="space-between" mb="xs">
                    <div>
                      <Text fw={700}>{r.employeeName}</Text>
                      <Text size="xs" c="dimmed">
                        {r.department} · {r.cycleName}
                      </Text>
                    </div>
                    <Badge variant="outline" size="xs">
                      {r.peerFeedbacks.length} peer note(s)
                    </Badge>
                  </Group>
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<MessageCircle size={13} />}
                    onClick={() => {
                      setActiveReview(r);
                      setMode('PEER');
                      setSummary('');
                      setRating(4);
                    }}
                  >
                    Submit Peer Feedback
                  </Button>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal
        opened={Boolean(activeReview)}
        onClose={() => setActiveReview(null)}
        title={mode === 'SELF' ? `Self Review — ${activeReview?.cycleName || ''}` : `Peer Feedback for ${activeReview?.employeeName || ''}`}
        centered
      >
        <Stack gap="md">
          <NumberInput label="Rating (1 to 5)" min={1} max={5} value={rating} onChange={(v) => setRating(Number(v) || 4)} />
          <Textarea
            label={mode === 'SELF' ? 'Key Achievements & Growth Areas' : 'Peer Observations & Collaboration Feedback'}
            minRows={4}
            value={summary}
            onChange={(e) => setSummary(e.currentTarget.value)}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setActiveReview(null)}>
              Cancel
            </Button>
            <Button loading={submitMutation.isPending} disabled={summary.trim().length < 4} onClick={() => submitMutation.mutate()}>
              Submit Feedback
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
