import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Briefcase, MapPin, UserPlus } from 'lucide-react';
import { JobOpeningItem, hiringApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';

export function EmployeeReferralPage() {
  const [selectedJob, setSelectedJob] = useState<JobOpeningItem | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const { data: openings = [] } = useQuery({
    queryKey: ['public-careers-openings'],
    queryFn: hiringApi.listPublicOpenings,
  });

  const referMutation = useMutation({
    mutationFn: () =>
      hiringApi.refer({
        jobId: selectedJob!._id,
        fullName,
        email,
        phone: phone || undefined,
        notes: notes || undefined,
      }),
    onSuccess: () => {
      notifications.show({
        title: 'Referral submitted!',
        message: `${fullName} has been added to ${selectedJob?.title}.`,
        color: 'teal',
      });
      setSelectedJob(null);
      setFullName('');
      setEmail('');
      setPhone('');
      setNotes('');
    },
    onError: (err: Error) => notifications.show({ title: 'Could not refer', message: err.message, color: 'red' }),
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Refer a Candidate"
        subtitle="Browse active open roles across WorkDoo and recommend great people from your network."
      />

      {openings.length === 0 ? (
        <EmptyState icon={<Briefcase size={22} />} title="No active openings" description="Open requisitions eligible for referrals appear here." />
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
          {openings.map((job) => (
            <Card key={job._id} withBorder radius="md" p="lg">
              <Group justify="space-between" mb="xs">
                <Badge variant="light" color="indigo">
                  {job.jobCode}
                </Badge>
                <Badge variant="outline" size="xs">
                  {job.workMode}
                </Badge>
              </Group>
              <Text fw={700} size="md" mb={4}>
                {job.title}
              </Text>
              <Group gap={4} mb="sm">
                <MapPin size={14} />
                <Text size="xs" c="dimmed">
                  {job.department} · {job.location}
                </Text>
              </Group>
              <Text size="sm" c="dimmed" mb="md" lineClamp={3}>
                {job.description}
              </Text>
              <Button fullWidth variant="light" leftSection={<UserPlus size={15} />} onClick={() => setSelectedJob(job)}>
                Refer Someone
              </Button>
            </Card>
          ))}
        </SimpleGrid>
      )}

      <Modal
        opened={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Refer Candidate — ${selectedJob.title}` : ''}
        centered
      >
        <Stack gap="sm">
          <TextInput label="Candidate Name" value={fullName} onChange={(e) => setFullName(e.currentTarget.value)} required />
          <TextInput label="Candidate Email" type="email" value={email} onChange={(e) => setEmail(e.currentTarget.value)} required />
          <TextInput label="Phone (optional)" value={phone} onChange={(e) => setPhone(e.currentTarget.value)} />
          <Textarea label="Why do you recommend them?" value={notes} onChange={(e) => setNotes(e.currentTarget.value)} />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setSelectedJob(null)}>
              Cancel
            </Button>
            <Button loading={referMutation.isPending} disabled={!fullName.trim() || !email.includes('@')} onClick={() => referMutation.mutate()}>
              Submit Referral
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
