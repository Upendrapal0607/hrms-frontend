import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  ScrollArea,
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
import { Briefcase, ExternalLink, Plus, Sparkles, Star, UserPlus, Users } from 'lucide-react';
import { aiApi } from '@/api/ai.api';
import { CandidateItem, JobOpeningItem, hiringApi } from '@/api/talent.api';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

const STAGES: CandidateItem['stage'][] = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'];

export function AdminHiringPage() {
  const { user } = useAuth();
  const isFullAdmin = user ? ['SYSTEM_ADMIN', 'OWNER', 'HR'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<string | null>('pipeline');

  // Create job modal
  const [jobOpen, setJobOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [workMode, setWorkMode] = useState<JobOpeningItem['workMode']>('HYBRID');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  // Interview modal
  const [intCand, setIntCand] = useState<CandidateItem | null>(null);
  const [roundName, setRoundName] = useState('Technical Round 1');
  const [scheduledAt, setScheduledAt] = useState('2026-05-05T11:00');
  const [interviewerName, setInterviewerName] = useState(user?.fullName || 'Hiring Manager');
  const [rating, setRating] = useState(4);
  const [feedback, setFeedback] = useState('');

  // Referral modal
  const [refOpen, setRefOpen] = useState(false);
  const [refJobId, setRefJobId] = useState<string | null>(null);
  const [refName, setRefName] = useState('');
  const [refEmail, setRefEmail] = useState('');

  // AI Screening modal
  const [aiScreenResult, setAiScreenResult] = useState<{
    candidateName: string;
    jobTitle: string;
    fitScore: number;
    matchedSignals: string[];
    recommendation: string;
    suggestedQuestions: string[];
  } | null>(null);

  const { data: openings = [] } = useQuery({
    queryKey: ['hiring-openings'],
    queryFn: hiringApi.listOpenings,
  });

  const { data: candidates = [] } = useQuery({
    queryKey: ['hiring-candidates'],
    queryFn: () => hiringApi.listCandidates(),
  });

  const createJobMutation = useMutation({
    mutationFn: () =>
      hiringApi.createOpening({
        title,
        department,
        location,
        workMode,
        employmentType: 'FULL_TIME',
        description,
        isPublic,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hiring-openings'] });
      notifications.show({ title: 'Job published', message: `"${title}" is live.`, color: 'teal' });
      setJobOpen(false);
      setTitle('');
      setDescription('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const stageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: CandidateItem['stage'] }) =>
      hiringApi.moveStage(id, { stage }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hiring-candidates'] });
      notifications.show({ title: 'Pipeline updated', message: 'Candidate moved.', color: 'teal' });
    },
  });

  const intMutation = useMutation({
    mutationFn: () =>
      hiringApi.addInterview(intCand!._id, {
        roundName,
        scheduledAt,
        interviewerName,
        rating,
        feedback,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hiring-candidates'] });
      notifications.show({ title: 'Interview logged', message: 'Scorecard saved.', color: 'teal' });
      setIntCand(null);
      setFeedback('');
    },
  });

  const referMutation = useMutation({
    mutationFn: () => hiringApi.refer({ jobId: refJobId!, fullName: refName, email: refEmail }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hiring-candidates'] });
      notifications.show({ title: 'Referral submitted', message: `${refName} added to pipeline.`, color: 'teal' });
      setRefOpen(false);
      setRefName('');
      setRefEmail('');
    },
  });

  const screenMutation = useMutation({
    mutationFn: (candidateId: string) => aiApi.screenCandidate(candidateId),
    onSuccess: (res) => setAiScreenResult(res),
    onError: (err: Error) => notifications.show({ title: 'AI Screening failed', message: err.message, color: 'red' }),
  });

  const openJobs = openings.filter((o) => o.status === 'OPEN').length;
  const activeCandidates = candidates.filter((c) => !['HIRED', 'REJECTED'].includes(c.stage)).length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Hiring & ATS Pipeline"
        subtitle="Manage job openings, Kanban candidate stages, interview scorecards, and employee referrals."
        actions={
          <Group gap="sm">
            <Button component="a" href="/careers" target="_blank" variant="default" leftSection={<ExternalLink size={15} />}>
              Public Careers
            </Button>
            <Button variant="light" leftSection={<UserPlus size={15} />} onClick={() => setRefOpen(true)}>
              Refer Candidate
            </Button>
            {isFullAdmin && (
              <Button leftSection={<Plus size={15} />} onClick={() => setJobOpen(true)}>
                Post Job Opening
              </Button>
            )}
          </Group>
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Open Roles" value={openJobs} color="indigo" icon={<Briefcase size={18} />} />
        <StatsCard label="Active Pipeline" value={activeCandidates} color="teal" icon={<Users size={18} />} />
        <StatsCard label="Offers Extended" value={candidates.filter((c) => c.stage === 'OFFER').length} color="amber" icon={<Star size={18} />} />
        <StatsCard label="Hired" value={candidates.filter((c) => c.stage === 'HIRED').length} color="teal" icon={<UserPlus size={18} />} />
      </SimpleGrid>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="pipeline">Kanban Pipeline ({candidates.length})</Tabs.Tab>
          <Tabs.Tab value="openings">Job Openings ({openings.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="pipeline">
          <ScrollArea>
            <Group align="flex-start" wrap="nowrap" gap="md" pb="md">
              {STAGES.map((stage) => {
                const colCards = candidates.filter((c) => c.stage === stage);
                return (
                  <Card key={stage} withBorder radius="md" p="sm" w={270} style={{ flexShrink: 0 }}>
                    <Group justify="space-between" mb="sm">
                      <Text fw={700} size="xs" tt="uppercase">
                        {stage}
                      </Text>
                      <Badge size="xs" variant="light">
                        {colCards.length}
                      </Badge>
                    </Group>
                    <Stack gap="sm">
                      {colCards.map((c) => (
                        <Card key={c._id} withBorder radius="sm" p="sm">
                          <Text fw={700} size="sm">
                            {c.fullName}
                          </Text>
                          <Text size="xs" c="dimmed" mb={6}>
                            {c.jobTitle} · {c.source}
                          </Text>
                          {c.interviews.length > 0 && (
                            <Badge size="xs" color="amber" variant="light" mb={6}>
                              {c.interviews.length} interview(s)
                            </Badge>
                          )}
                          <Select
                            size="xs"
                            value={c.stage}
                            onChange={(v) => v && stageMutation.mutate({ id: c._id, stage: v as CandidateItem['stage'] })}
                            data={STAGES}
                            mb={6}
                          />
                          <Group gap={4} grow>
                            <Button size="compact-xs" variant="subtle" onClick={() => setIntCand(c)}>
                              + Interview
                            </Button>
                            <Button
                              size="compact-xs"
                              variant="light"
                              color="violet"
                              leftSection={<Sparkles size={12} />}
                              loading={screenMutation.isPending && screenMutation.variables === c._id}
                              onClick={() => screenMutation.mutate(c._id)}
                            >
                              AI Screen
                            </Button>
                          </Group>
                        </Card>
                      ))}
                    </Stack>
                  </Card>
                );
              })}
            </Group>
          </ScrollArea>
        </Tabs.Panel>

        <Tabs.Panel value="openings">
          <Table.ScrollContainer minWidth={680}>
            <Table verticalSpacing="sm" withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Code</Table.Th>
                  <Table.Th>Role</Table.Th>
                  <Table.Th>Department / Location</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Public</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {openings.map((j) => (
                  <Table.Tr key={j._id}>
                    <Table.Td fw={700}>{j.jobCode}</Table.Td>
                    <Table.Td fw={600}>{j.title}</Table.Td>
                    <Table.Td>
                      {j.department} · {j.location} ({j.workMode})
                    </Table.Td>
                    <Table.Td>
                      <StatusBadge status={j.status} />
                    </Table.Td>
                    <Table.Td>{j.isPublic ? 'Yes' : 'Internal'}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Tabs.Panel>
      </Tabs>

      <Modal opened={jobOpen} onClose={() => setJobOpen(false)} title="Create Job Opening" size="md" centered>
        <Stack gap="sm">
          <TextInput label="Job Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required />
          <Group grow>
            <TextInput label="Department" value={department} onChange={(e) => setDepartment(e.currentTarget.value)} required />
            <TextInput label="Location" value={location} onChange={(e) => setLocation(e.currentTarget.value)} required />
          </Group>
          <Select label="Work Mode" value={workMode} onChange={(v) => setWorkMode((v as typeof workMode) || 'HYBRID')} data={['ONSITE', 'HYBRID', 'REMOTE']} />
          <Textarea label="Role Description" minRows={3} value={description} onChange={(e) => setDescription(e.currentTarget.value)} required />
          <Switch label="List on public /careers portal" checked={isPublic} onChange={(e) => setIsPublic(e.currentTarget.checked)} />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setJobOpen(false)}>
              Cancel
            </Button>
            <Button loading={createJobMutation.isPending} disabled={!title.trim() || description.trim().length < 5} onClick={() => createJobMutation.mutate()}>
              Publish Opening
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={Boolean(intCand)} onClose={() => setIntCand(null)} title={`Interview Feedback — ${intCand?.fullName || ''}`} centered>
        <Stack gap="sm">
          <TextInput label="Round Name" value={roundName} onChange={(e) => setRoundName(e.currentTarget.value)} required />
          <TextInput label="Date & Time" value={scheduledAt} onChange={(e) => setScheduledAt(e.currentTarget.value)} required />
          <TextInput label="Interviewer" value={interviewerName} onChange={(e) => setInterviewerName(e.currentTarget.value)} required />
          <NumberInput label="Score (1-5)" min={1} max={5} value={rating} onChange={(v) => setRating(Number(v) || 3)} />
          <Textarea label="Feedback Summary" value={feedback} onChange={(e) => setFeedback(e.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setIntCand(null)}>
              Cancel
            </Button>
            <Button loading={intMutation.isPending} onClick={() => intMutation.mutate()}>
              Save Scorecard
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={refOpen} onClose={() => setRefOpen(false)} title="Refer a Candidate" centered>
        <Stack gap="sm">
          <Select
            label="Target Role"
            value={refJobId}
            onChange={setRefJobId}
            data={openings.filter((o) => o.status === 'OPEN').map((o) => ({ value: o._id, label: `${o.jobCode} — ${o.title}` }))}
            required
          />
          <TextInput label="Candidate Name" value={refName} onChange={(e) => setRefName(e.currentTarget.value)} required />
          <TextInput label="Candidate Email" type="email" value={refEmail} onChange={(e) => setRefEmail(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setRefOpen(false)}>
              Cancel
            </Button>
            <Button loading={referMutation.isPending} disabled={!refJobId || !refName.trim()} onClick={() => referMutation.mutate()}>
              Submit Referral
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={Boolean(aiScreenResult)}
        onClose={() => setAiScreenResult(null)}
        title={`AI Candidate Screening — ${aiScreenResult?.candidateName || ''}`}
        size="md"
        centered
      >
        {aiScreenResult && (
          <Stack gap="sm">
            <Group justify="space-between">
              <Text size="sm" fw={600}>
                {aiScreenResult.jobTitle}
              </Text>
              <Badge size="lg" color={aiScreenResult.fitScore >= 70 ? 'teal' : aiScreenResult.fitScore >= 45 ? 'yellow' : 'red'}>
                Fit Score: {aiScreenResult.fitScore}%
              </Badge>
            </Group>
            <Text size="sm">{aiScreenResult.recommendation}</Text>
            {aiScreenResult.matchedSignals.length > 0 && (
              <div>
                <Text size="xs" fw={700} c="dimmed" mb={4}>
                  MATCHED SIGNALS
                </Text>
                <Group gap={6}>
                  {aiScreenResult.matchedSignals.map((sig) => (
                    <Badge key={sig} variant="light" color="blue">
                      {sig}
                    </Badge>
                  ))}
                </Group>
              </div>
            )}
            {aiScreenResult.suggestedQuestions.length > 0 && (
              <div>
                <Text size="xs" fw={700} c="dimmed" mb={4}>
                  SUGGESTED INTERVIEW QUESTIONS
                </Text>
                <Stack gap={4}>
                  {aiScreenResult.suggestedQuestions.map((q) => (
                    <Text key={q} size="xs">
                      • {q}
                    </Text>
                  ))}
                </Stack>
              </div>
            )}
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
