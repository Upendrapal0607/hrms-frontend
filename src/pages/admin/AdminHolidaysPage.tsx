import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Edit2, MapPin, Plus, Sparkles, Trash2 } from 'lucide-react';
import { HolidayRecord, holidaysApi } from '@/api/time.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { useAuth } from '@/context/AuthContext';

export function AdminHolidaysPage() {
  const { user } = useAuth();
  const isFullAdmin = user ? ['SYSTEM_ADMIN', 'OWNER', 'HR'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HolidayRecord | null>(null);
  const [name, setName] = useState('');
  const [holidayDate, setHolidayDate] = useState('2026-01-26');
  const [type, setType] = useState<'NATIONAL' | 'REGIONAL' | 'OPTIONAL'>('NATIONAL');
  const [isPublished, setIsPublished] = useState(true);

  const { data: holidays = [], isLoading } = useQuery({
    queryKey: ['holidays'],
    queryFn: holidaysApi.list,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        return holidaysApi.update(editing._id, { name, holidayDate, type, isPublished });
      }
      return holidaysApi.create({ name, holidayDate, type, isPublished });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      notifications.show({
        title: editing ? 'Holiday updated' : 'Holiday added',
        message: `"${name}" saved to calendar.`,
        color: 'teal',
      });
      closeModal();
    },
    onError: (err: Error) => {
      notifications.show({ title: 'Save failed', message: err.message, color: 'red' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: holidaysApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      notifications.show({ title: 'Deleted', message: 'Holiday removed from calendar.', color: 'gray' });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setHolidayDate('2026-05-01');
    setType('NATIONAL');
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (h: HolidayRecord) => {
    setEditing(h);
    setName(h.name);
    setHolidayDate(h.holidayDate);
    setType(h.type);
    setIsPublished(h.isPublished);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const nationalCount = holidays.filter((h) => h.type === 'NATIONAL').length;
  const regionalCount = holidays.filter((h) => h.type === 'REGIONAL').length;
  const optionalCount = holidays.filter((h) => h.type === 'OPTIONAL').length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Holiday Calendar"
        subtitle="Manage national, regional, and optional holidays respected across attendance and leave calculations."
        actions={
          isFullAdmin ? (
            <Button leftSection={<Plus size={16} />} onClick={openCreate}>
              Add Holiday
            </Button>
          ) : null
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Total Holidays" value={holidays.length} icon={<CalendarDays size={18} />} />
        <StatsCard label="National" value={nationalCount} color="indigo" icon={<CheckCircle2 size={18} />} />
        <StatsCard label="Regional" value={regionalCount} color="teal" icon={<MapPin size={18} />} />
        <StatsCard label="Optional" value={optionalCount} color="amber" icon={<Sparkles size={18} />} />
      </SimpleGrid>

      {holidays.length === 0 && !isLoading ? (
        <EmptyState
          icon={<CalendarDays size={22} />}
          title="No holidays configured"
          description="Add official company holidays so leave quotas and attendance ignore non-working days."
          action={
            isFullAdmin ? (
              <Button leftSection={<Plus size={16} />} onClick={openCreate}>
                Add First Holiday
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Table.ScrollContainer minWidth={600}>
          <Table verticalSpacing="sm" highlightOnHover withTableBorder>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Date</Table.Th>
                <Table.Th>Holiday Name</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Visibility</Table.Th>
                {isFullAdmin && <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {holidays.map((h) => (
                <Table.Tr key={h._id}>
                  <Table.Td>
                    <Text fw={600} size="sm">
                      {h.holidayDate}
                    </Text>
                  </Table.Td>
                  <Table.Td>{h.name}</Table.Td>
                  <Table.Td>
                    <Badge
                      variant="light"
                      color={h.type === 'NATIONAL' ? 'indigo' : h.type === 'REGIONAL' ? 'teal' : 'amber'}
                    >
                      {h.type}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Badge variant="dot" color={h.isPublished ? 'teal' : 'gray'}>
                      {h.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </Table.Td>
                  {isFullAdmin && (
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Group gap="xs" justify="flex-end">
                        <ActionIcon variant="subtle" onClick={() => openEdit(h)} aria-label="Edit holiday">
                          <Edit2 size={15} />
                        </ActionIcon>
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          onClick={() => deleteMutation.mutate(h._id)}
                          aria-label="Delete holiday"
                        >
                          <Trash2 size={15} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      <Modal opened={modalOpen} onClose={closeModal} title={editing ? 'Edit Holiday' : 'Add Holiday'} centered>
        <Stack gap="md">
          <TextInput
            label="Holiday Name"
            placeholder="e.g. Republic Day"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            required
          />
          <TextInput
            label="Date"
            type="date"
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.currentTarget.value)}
            required
          />
          <Select
            label="Type"
            value={type}
            onChange={(val) => setType((val as HolidayRecord['type']) || 'NATIONAL')}
            data={[
              { value: 'NATIONAL', label: 'National Holiday' },
              { value: 'REGIONAL', label: 'Regional Holiday' },
              { value: 'OPTIONAL', label: 'Optional / Floating Holiday' },
            ]}
          />
          <Switch
            label="Published to employees"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.currentTarget.checked)}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={closeModal}>
              Cancel
            </Button>
            <Button loading={saveMutation.isPending} disabled={!name.trim()} onClick={() => saveMutation.mutate()}>
              {editing ? 'Update Holiday' : 'Create Holiday'}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
