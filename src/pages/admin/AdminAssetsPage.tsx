import { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, Laptop, PackageCheck, Plus, RotateCcw, Search, UserPlus, Wrench, X } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { AssetItem, assetsApi } from '@/api/ops.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export function AdminAssetsPage() {
  const { user } = useAuth();
  const isFullAdmin = user ? ['SYSTEM_ADMIN', 'OWNER', 'HR'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<string | null>('inventory');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetItem['category']>('LAPTOP');
  const [brand, setBrand] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseCost, setPurchaseCost] = useState(0);
  const [notes, setNotes] = useState('');

  const [assignId, setAssignId] = useState<string | null>(null);
  const [assignEmpId, setAssignEmpId] = useState<string | null>(null);

  const [returnId, setReturnId] = useState<string | null>(null);
  const [returnCondition, setReturnCondition] = useState<AssetItem['condition']>('GOOD');

  const { data: assets = [] } = useQuery({
    queryKey: ['admin-assets', search, statusFilter],
    queryFn: () =>
      assetsApi.list({
        search: search || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      }),
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['admin-asset-requests'],
    queryFn: () => assetsApi.listRequests(),
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-assets'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      assetsApi.create({
        name,
        category,
        brand,
        serialNumber,
        purchaseCost,
        notes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-assets'] });
      notifications.show({ title: 'Asset registered', message: `"${name}" added to inventory.`, color: 'teal' });
      setCreateOpen(false);
      setName('');
      setBrand('');
      setSerialNumber('');
      setNotes('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const assignMutation = useMutation({
    mutationFn: () => assetsApi.assign(assignId!, assignEmpId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-assets'] });
      notifications.show({ title: 'Asset assigned', message: 'Assigned to employee.', color: 'teal' });
      setAssignId(null);
      setAssignEmpId(null);
    },
  });

  const returnMutation = useMutation({
    mutationFn: () => assetsApi.returnAsset(returnId!, returnCondition),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-assets'] });
      notifications.show({ title: 'Asset returned', message: 'Returned to inventory.', color: 'indigo' });
      setReturnId(null);
    },
  });

  const decideReqMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'FULFILLED' | 'REJECTED' }) =>
      assetsApi.decideRequest(id, { decision }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-asset-requests'] });
      notifications.show({ title: 'Updated', message: 'Asset request updated.', color: 'teal' });
    },
  });

  const assignedCount = assets.filter((a) => a.status === 'ASSIGNED').length;
  const availableCount = assets.filter((a) => a.status === 'AVAILABLE').length;
  const pendingReqCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Assets & Equipment"
        subtitle="Track company laptops, monitors, serial numbers, allocations, and hardware requests."
        actions={
          isFullAdmin ? (
            <Button leftSection={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
              Register Asset
            </Button>
          ) : null
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Total Assets" value={assets.length} icon={<Laptop size={18} />} />
        <StatsCard label="Assigned" value={assignedCount} color="indigo" icon={<PackageCheck size={18} />} />
        <StatsCard label="Available" value={availableCount} color="teal" icon={<CheckCircle2 size={18} />} />
        <StatsCard label="Pending Requests" value={pendingReqCount} color="amber" icon={<Wrench size={18} />} />
      </SimpleGrid>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="inventory">Inventory ({assets.length})</Tabs.Tab>
          <Tabs.Tab value="requests">
            Requests Queue{' '}
            {pendingReqCount > 0 && (
              <Badge ml={6} size="xs" color="red">
                {pendingReqCount}
              </Badge>
            )}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="inventory">
          <Stack gap="md">
            <Group gap="sm">
              <TextInput
                placeholder="Search tag, model, serial, assignee..."
                leftSection={<Search size={15} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                w={280}
              />
              <Select
                w={170}
                value={statusFilter}
                onChange={(v) => setStatusFilter(v || 'ALL')}
                data={['ALL', 'AVAILABLE', 'ASSIGNED', 'MAINTENANCE', 'RETIRED']}
              />
            </Group>

            {assets.length === 0 ? (
              <EmptyState icon={<Laptop size={22} />} title="No assets found" description="Register company hardware to start tracking." />
            ) : (
              <Table.ScrollContainer minWidth={720}>
                <Table verticalSpacing="sm" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Tag</Table.Th>
                      <Table.Th>Asset</Table.Th>
                      <Table.Th>Serial</Table.Th>
                      <Table.Th>Condition</Table.Th>
                      <Table.Th>Status</Table.Th>
                      <Table.Th>Assigned To</Table.Th>
                      {isFullAdmin && <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {assets.map((a) => (
                      <Table.Tr key={a._id}>
                        <Table.Td fw={600}>{a.assetTag}</Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={600}>
                            {a.name}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {a.category} {a.brand ? `· ${a.brand}` : ''}
                          </Text>
                        </Table.Td>
                        <Table.Td>{a.serialNumber || '—'}</Table.Td>
                        <Table.Td>
                          <Badge variant="outline" size="xs">
                            {a.condition}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <StatusBadge status={a.status} />
                        </Table.Td>
                        <Table.Td>{a.assignedToName || 'In Stock'}</Table.Td>
                        {isFullAdmin && (
                          <Table.Td style={{ textAlign: 'right' }}>
                            {a.status === 'AVAILABLE' && (
                              <Button
                                size="xs"
                                variant="light"
                                leftSection={<UserPlus size={14} />}
                                onClick={() => setAssignId(a._id)}
                              >
                                Assign
                              </Button>
                            )}
                            {a.status === 'ASSIGNED' && (
                              <Button
                                size="xs"
                                variant="light"
                                color="amber"
                                leftSection={<RotateCcw size={14} />}
                                onClick={() => setReturnId(a._id)}
                              >
                                Return
                              </Button>
                            )}
                          </Table.Td>
                        )}
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="requests">
          {requests.length === 0 ? (
            <EmptyState icon={<Wrench size={22} />} title="No equipment requests" description="No employees have requested new assets yet." />
          ) : (
            <Table.ScrollContainer minWidth={680}>
              <Table verticalSpacing="sm" withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Employee</Table.Th>
                    <Table.Th>Category</Table.Th>
                    <Table.Th>Urgency</Table.Th>
                    <Table.Th>Justification</Table.Th>
                    <Table.Th>Status</Table.Th>
                    {isFullAdmin && <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {requests.map((r) => (
                    <Table.Tr key={r._id}>
                      <Table.Td fw={600}>{r.employeeName}</Table.Td>
                      <Table.Td>{r.assetCategory}</Table.Td>
                      <Table.Td>
                        <Badge color={r.urgency === 'HIGH' ? 'red' : r.urgency === 'MEDIUM' ? 'amber' : 'gray'} variant="light">
                          {r.urgency}
                        </Badge>
                      </Table.Td>
                      <Table.Td maw={260}>{r.justification}</Table.Td>
                      <Table.Td>
                        <StatusBadge status={r.status} />
                      </Table.Td>
                      {isFullAdmin && (
                        <Table.Td style={{ textAlign: 'right' }}>
                          {r.status === 'PENDING' && (
                            <Group gap="xs" justify="flex-end">
                              <Button
                                size="xs"
                                color="teal"
                                variant="light"
                                leftSection={<Check size={14} />}
                                onClick={() => decideReqMutation.mutate({ id: r._id, decision: 'APPROVED' })}
                              >
                                Approve
                              </Button>
                              <Button
                                size="xs"
                                color="red"
                                variant="light"
                                leftSection={<X size={14} />}
                                onClick={() => decideReqMutation.mutate({ id: r._id, decision: 'REJECTED' })}
                              >
                                Reject
                              </Button>
                            </Group>
                          )}
                          {r.status === 'APPROVED' && (
                            <Button
                              size="xs"
                              color="indigo"
                              variant="light"
                              onClick={() => decideReqMutation.mutate({ id: r._id, decision: 'FULFILLED' })}
                            >
                              Mark Fulfilled
                            </Button>
                          )}
                        </Table.Td>
                      )}
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Register New Asset" centered>
        <Stack gap="sm">
          <TextInput label="Asset Name / Model" placeholder="MacBook Pro 16 M3" value={name} onChange={(e) => setName(e.currentTarget.value)} required />
          <Group grow>
            <Select
              label="Category"
              value={category}
              onChange={(v) => setCategory((v as AssetItem['category']) || 'LAPTOP')}
              data={['LAPTOP', 'MONITOR', 'PHONE', 'ACCESSORY', 'SOFTWARE_LICENSE', 'OTHER']}
            />
            <TextInput label="Brand" value={brand} onChange={(e) => setBrand(e.currentTarget.value)} />
          </Group>
          <Group grow>
            <TextInput label="Serial Number" value={serialNumber} onChange={(e) => setSerialNumber(e.currentTarget.value)} />
            <NumberInput label="Purchase Cost (USD)" min={0} value={purchaseCost} onChange={(v) => setPurchaseCost(Number(v) || 0)} />
          </Group>
          <Textarea label="Notes" value={notes} onChange={(e) => setNotes(e.currentTarget.value)} />
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button loading={createMutation.isPending} disabled={!name.trim()} onClick={() => createMutation.mutate()}>
              Save Asset
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={Boolean(assignId)} onClose={() => setAssignId(null)} title="Assign Asset to Employee" centered>
        <Stack gap="md">
          <Select
            label="Employee"
            searchable
            value={assignEmpId}
            onChange={setAssignEmpId}
            data={(employeesResp?.data || []).map((e) => ({ value: e._id, label: `${e.employeeCode} — ${e.fullName}` }))}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setAssignId(null)}>
              Cancel
            </Button>
            <Button loading={assignMutation.isPending} disabled={!assignEmpId} onClick={() => assignMutation.mutate()}>
              Assign Asset
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={Boolean(returnId)} onClose={() => setReturnId(null)} title="Record Asset Return" centered>
        <Stack gap="md">
          <Select
            label="Return Condition"
            value={returnCondition}
            onChange={(v) => setReturnCondition((v as AssetItem['condition']) || 'GOOD')}
            data={['NEW', 'GOOD', 'FAIR', 'DAMAGED']}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setReturnId(null)}>
              Cancel
            </Button>
            <Button loading={returnMutation.isPending} onClick={() => returnMutation.mutate()}>
              Confirm Return
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
