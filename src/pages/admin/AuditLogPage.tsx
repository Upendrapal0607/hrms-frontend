import {
  Badge,
  Card,
  Group,
  Pagination,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { History, Search } from 'lucide-react';
import { useState } from 'react';
import { settingsApi } from '@/api/settings.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';

export function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('all');
  const [actor, setActor] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, search, area, actor],
    queryFn: () => settingsApi.listAuditLogs({ page, limit: 25, search, area, actor }),
  });

  const logs = data?.data || [];
  const total = data?.meta?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / 25));

  return (
    <Stack gap="md">
      <PageHeader
        title="Audit log"
        subtitle="Chronological immutable record of changes across all WorkDoo modules."
        breadcrumbs={[
          { label: 'Admin', path: '/hr/admin' },
          { label: 'Admin' },
          { label: 'Audit log' },
        ]}
      />

      <Card p="md">
        <Group gap="sm" mb="md" wrap="wrap">
          <TextInput
            placeholder="Search actor, action, target, or summary"
            leftSection={<Search size={15} />}
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value);
              setPage(1);
            }}
            style={{ flex: 1, minWidth: 240 }}
          />
          <Select
            placeholder="All areas"
            value={area}
            onChange={(v) => {
              setArea(v || 'all');
              setPage(1);
            }}
            data={[
              { value: 'all', label: 'All areas' },
              ...(data?.filters?.areas || []).map((a) => ({ value: a, label: a })),
            ]}
            w={160}
          />
          <Select
            placeholder="All actors"
            value={actor}
            onChange={(v) => {
              setActor(v || 'all');
              setPage(1);
            }}
            data={[
              { value: 'all', label: 'All actors' },
              ...(data?.filters?.actors || []).map((a) => ({ value: a, label: a })),
            ]}
            w={220}
          />
        </Group>

        {isLoading ? (
          <Stack gap="xs">
            <Skeleton height={38} />
            <Skeleton height={38} />
            <Skeleton height={38} />
          </Stack>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<History size={22} />}
            title="No audit events match"
            description="Adjust your search or area filter to view historical events."
          />
        ) : (
          <>
            <Table.ScrollContainer minWidth={780}>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Time</Table.Th>
                    <Table.Th>Actor</Table.Th>
                    <Table.Th>Action</Table.Th>
                    <Table.Th>Target</Table.Th>
                    <Table.Th>Summary</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {logs.map((row) => (
                    <Table.Tr key={row._id}>
                      <Table.Td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                        {new Date(row.occurredAt).toLocaleString()}
                      </Table.Td>
                      <Table.Td fw={500}>{row.actorLabel}</Table.Td>
                      <Table.Td>
                        <Badge variant="light" color="brand" size="sm">
                          {row.action}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Text size="xs" c="dimmed">
                          {row.targetType ? `${row.targetType} ${row.targetId || ''}` : '—'}
                        </Text>
                      </Table.Td>
                      <Table.Td>{row.summary}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>

            {totalPages > 1 && (
              <Group justify="flex-end" mt="md">
                <Pagination value={page} onChange={setPage} total={totalPages} />
              </Group>
            )}
          </>
        )}
      </Card>
    </Stack>
  );
}
