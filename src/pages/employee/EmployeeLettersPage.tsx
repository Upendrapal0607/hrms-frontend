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
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileBadge, Plus } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { LetterItem, lettersApi } from '@/api/ops.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export function EmployeeLettersPage() {
  const queryClient = useQueryClient();
  const [reqOpen, setReqOpen] = useState(false);
  const [letterType, setLetterType] = useState<LetterItem['type']>('BONAFIDE');
  const [purpose, setPurpose] = useState('');

  const { data } = useQuery({
    queryKey: ['my-letters'],
    queryFn: lettersApi.getMy,
  });

  const reqMutation = useMutation({
    mutationFn: () => lettersApi.createRequest({ type: letterType, purpose }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-letters'] });
      notifications.show({ title: 'Letter requested', message: 'Sent to People & HR for issuance.', color: 'teal' });
      setReqOpen(false);
      setPurpose('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const letters = data?.letters || [];
  const requests = data?.requests || [];

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Official Letters"
        subtitle="Download HR-issued certificates or submit a request for Bonafide, Address Proof, or Experience letters."
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => setReqOpen(true)}>
            Request Letter
          </Button>
        }
      />

      {letters.length === 0 ? (
        <EmptyState
          icon={<FileBadge size={22} />}
          title="No letters issued yet"
          description="Request a Bonafide, Address Proof, or Experience letter using the button above."
        />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {letters.map((l) => (
            <Card key={l._id} withBorder radius="md" p="lg">
              <Group justify="space-between" mb="xs">
                <Badge variant="light" color="indigo">
                  {l.letterNumber}
                </Badge>
                <Badge variant="outline" size="xs">
                  {l.type}
                </Badge>
              </Group>
              <Text fw={700} size="md" mb={4}>
                {l.title}
              </Text>
              <Text size="xs" c="dimmed" mb="md">
                Issued {new Date(l.issuedAt).toLocaleDateString()} · Signed by {l.signatoryName}
              </Text>
              <Button
                fullWidth
                variant="light"
                leftSection={<Download size={15} />}
                onClick={() => filesApi.triggerDownload(`/letters/${l._id}/pdf`, `${l.letterNumber}.pdf`)}
              >
                Download Official PDF
              </Button>
            </Card>
          ))}
        </SimpleGrid>
      )}

      {requests.length > 0 && (
        <Card withBorder radius="md" p="md">
          <Text fw={600} mb="sm">
            My Letter Requests
          </Text>
          <Table verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Type</Table.Th>
                <Table.Th>Purpose</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Requested</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {requests.map((r) => (
                <Table.Tr key={r._id}>
                  <Table.Td fw={500}>{r.type}</Table.Td>
                  <Table.Td>{r.purpose}</Table.Td>
                  <Table.Td>
                    <StatusBadge status={r.status} />
                  </Table.Td>
                  <Table.Td>{new Date(r.createdAt).toLocaleDateString()}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Card>
      )}

      <Modal opened={reqOpen} onClose={() => setReqOpen(false)} title="Request Official HR Letter" centered>
        <Stack gap="md">
          <Select
            label="Letter Type"
            value={letterType}
            onChange={(v) => setLetterType((v as LetterItem['type']) || 'BONAFIDE')}
            data={['BONAFIDE', 'ADDRESS_PROOF', 'EXPERIENCE', 'INCREMENT', 'CUSTOM']}
          />
          <Textarea
            label="Purpose / Notes"
            placeholder="Visa application / Bank loan verification..."
            value={purpose}
            onChange={(e) => setPurpose(e.currentTarget.value)}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setReqOpen(false)}>
              Cancel
            </Button>
            <Button loading={reqMutation.isPending} disabled={purpose.trim().length < 4} onClick={() => reqMutation.mutate()}>
              Submit Request
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
