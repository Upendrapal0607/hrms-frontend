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
import { Laptop, Plus } from 'lucide-react';
import { AssetItem, assetsApi } from '@/api/ops.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export function EmployeeAssetsPage() {
  const queryClient = useQueryClient();
  const [reqOpen, setReqOpen] = useState(false);
  const [category, setCategory] = useState<AssetItem['category']>('LAPTOP');
  const [urgency, setUrgency] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [justification, setJustification] = useState('');

  const { data } = useQuery({
    queryKey: ['my-assets'],
    queryFn: assetsApi.getMy,
  });

  const reqMutation = useMutation({
    mutationFn: () => assetsApi.createRequest({ assetCategory: category, urgency, justification }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-assets'] });
      notifications.show({ title: 'Request submitted', message: 'IT/HR will review your equipment request.', color: 'teal' });
      setReqOpen(false);
      setJustification('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const assigned = data?.assignedAssets || [];
  const requests = data?.requests || [];

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Assigned Assets"
        subtitle="View company hardware issued to you and submit new equipment or upgrade requests."
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => setReqOpen(true)}>
            Request Equipment
          </Button>
        }
      />

      {assigned.length === 0 ? (
        <EmptyState
          icon={<Laptop size={22} />}
          title="No hardware assigned"
          description="Need a laptop, external monitor, or accessory? Submit a request below."
        />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {assigned.map((a) => (
            <Card key={a._id} withBorder radius="md" p="lg">
              <Group justify="space-between" mb="xs">
                <Badge variant="light" color="indigo">
                  {a.assetTag}
                </Badge>
                <StatusBadge status={a.status} />
              </Group>
              <Text fw={700} size="md">
                {a.name}
              </Text>
              <Text size="xs" c="dimmed" mb="sm">
                {a.category} {a.brand ? `· ${a.brand}` : ''}
              </Text>
              <Text size="xs" c="dimmed">
                Serial: {a.serialNumber || 'N/A'} · Condition: {a.condition}
              </Text>
              {a.assignedAt && (
                <Text size="xs" c="dimmed" mt={4}>
                  Assigned on {new Date(a.assignedAt).toLocaleDateString()}
                </Text>
              )}
            </Card>
          ))}
        </SimpleGrid>
      )}

      {requests.length > 0 && (
        <Card withBorder radius="md" p="md">
          <Text fw={600} mb="sm">
            My Equipment Requests
          </Text>
          <Table verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Category</Table.Th>
                <Table.Th>Urgency</Table.Th>
                <Table.Th>Justification</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {requests.map((r) => (
                <Table.Tr key={r._id}>
                  <Table.Td fw={500}>{r.assetCategory}</Table.Td>
                  <Table.Td>{r.urgency}</Table.Td>
                  <Table.Td>{r.justification}</Table.Td>
                  <Table.Td>
                    <StatusBadge status={r.status} />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Card>
      )}

      <Modal opened={reqOpen} onClose={() => setReqOpen(false)} title="Request Company Equipment" centered>
        <Stack gap="md">
          <Select
            label="Category"
            value={category}
            onChange={(v) => setCategory((v as AssetItem['category']) || 'LAPTOP')}
            data={['LAPTOP', 'MONITOR', 'PHONE', 'ACCESSORY', 'SOFTWARE_LICENSE', 'OTHER']}
          />
          <Select
            label="Urgency"
            value={urgency}
            onChange={(v) => setUrgency((v as 'LOW' | 'MEDIUM' | 'HIGH') || 'MEDIUM')}
            data={['LOW', 'MEDIUM', 'HIGH']}
          />
          <Textarea
            label="Business Justification"
            placeholder="Need 27-inch monitor for multi-file debugging..."
            value={justification}
            onChange={(e) => setJustification(e.currentTarget.value)}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setReqOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={reqMutation.isPending}
              disabled={justification.trim().length < 4}
              onClick={() => reqMutation.mutate()}
            >
              Submit Request
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
