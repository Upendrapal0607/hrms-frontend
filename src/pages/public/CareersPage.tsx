import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Container,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Briefcase, MapPin, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JobOpeningItem, hiringApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';

export function CareersPage() {
  const [selectedJob, setSelectedJob] = useState<JobOpeningItem | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [notes, setNotes] = useState('');

  const { data: openings = [] } = useQuery({
    queryKey: ['public-careers-openings'],
    queryFn: hiringApi.listPublicOpenings,
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      hiringApi.applyPublic(selectedJob!._id, {
        fullName,
        email,
        phone,
        resumeUrl: resumeUrl || undefined,
        notes,
      }),
    onSuccess: () => {
      notifications.show({
        title: 'Application submitted!',
        message: `Thanks for applying to ${selectedJob?.title}. Our talent team will reach out.`,
        color: 'teal',
      });
      setSelectedJob(null);
      setFullName('');
      setEmail('');
      setPhone('');
      setResumeUrl('');
      setNotes('');
    },
    onError: (err: Error) => notifications.show({ title: 'Submission failed', message: err.message, color: 'red' }),
  });

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <Group justify="space-between">
          <div>
            <Title order={1}>Join Our Team</Title>
            <Text c="dimmed">Explore open roles and apply directly — powered by WorkDoo HRMS.</Text>
          </div>
          <Button component={Link} to="/login" variant="default" leftSection={<ArrowLeft size={15} />}>
            Employee Sign In
          </Button>
        </Group>

        {openings.length === 0 ? (
          <EmptyState
            icon={<Briefcase size={22} />}
            title="No open roles right now"
            description="Check back soon — we post new openings regularly."
          />
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {openings.map((job) => (
              <Card key={job._id} withBorder radius="md" p="lg">
                <Group justify="space-between" mb="xs">
                  <Badge variant="light" color="indigo">
                    {job.department}
                  </Badge>
                  <Badge variant="outline" size="xs">
                    {job.workMode} · {job.employmentType.replace('_', ' ')}
                  </Badge>
                </Group>
                <Title order={4} mb={6}>
                  {job.title}
                </Title>
                <Group gap={6} mb="sm">
                  <MapPin size={14} />
                  <Text size="xs" c="dimmed">
                    {job.location} · {job.openingsCount} opening(s)
                  </Text>
                </Group>
                <Text size="sm" c="dimmed" mb="md" lineClamp={3}>
                  {job.description}
                </Text>
                <Button fullWidth variant="light" leftSection={<Send size={15} />} onClick={() => setSelectedJob(job)}>
                  Apply Now
                </Button>
              </Card>
            ))}
          </SimpleGrid>
        )}
      </Stack>

      <Modal
        opened={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Apply for ${selectedJob.title}` : ''}
        size="md"
        centered
      >
        <Stack gap="sm">
          <TextInput label="Full Name" value={fullName} onChange={(e) => setFullName(e.currentTarget.value)} required />
          <TextInput label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.currentTarget.value)} required />
          <TextInput label="Phone Number" value={phone} onChange={(e) => setPhone(e.currentTarget.value)} />
          <TextInput label="Portfolio / LinkedIn / Resume URL" value={resumeUrl} onChange={(e) => setResumeUrl(e.currentTarget.value)} />
          <Textarea label="Cover Note" rows={3} value={notes} onChange={(e) => setNotes(e.currentTarget.value)} />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setSelectedJob(null)}>
              Cancel
            </Button>
            <Button loading={applyMutation.isPending} disabled={!fullName.trim() || !email.includes('@')} onClick={() => applyMutation.mutate()}>
              Submit Application
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}
