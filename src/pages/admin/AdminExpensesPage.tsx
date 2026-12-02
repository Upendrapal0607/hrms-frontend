import { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Check, Clock, Download, Receipt, Search, Wallet, X } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { ExpenseClaimItem, expensesApi } from '@/api/ops.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export function AdminExpensesPage() {
  const { user } = useAuth();
  const isFinanceOrOwner = user ? ['SYSTEM_ADMIN', 'OWNER', 'FINANCE'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<string | null>('claims');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [inspectClaim, setInspectClaim] = useState<ExpenseClaimItem | null>(null);

  const { data: claims = [] } = useQuery({
    queryKey: ['admin-expense-claims', statusFilter, search],
    queryFn: () =>
      expensesApi.listClaims({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: search || undefined,
      }),
  });

  const { data: advances = [] } = useQuery({
    queryKey: ['admin-salary-advances'],
    queryFn: () => expensesApi.listAdvances(),
  });

  const claimMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'MANAGER_APPROVE' | 'FINANCE_APPROVE' | 'MARK_PAID' | 'REJECT';
    }) => expensesApi.decideClaim(id, { action }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-expense-claims'] });
      notifications.show({ title: `${updated.claimNumber} updated`, message: `Moved to ${updated.status}.`, color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Action failed', message: err.message, color: 'red' }),
  });

  const advMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'DISBURSED' | 'SETTLED' | 'REJECTED' }) =>
      expensesApi.decideAdvance(id, { decision }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-salary-advances'] });
      notifications.show({ title: 'Advance updated', message: 'Status saved.', color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Action failed', message: err.message, color: 'red' }),
  });

  const pendingClaims = claims.filter((c) => c.status === 'SUBMITTED' || c.status === 'MANAGER_APPROVED').length;
  const totalApprovedAmount = claims
    .filter((c) => ['MANAGER_APPROVED', 'FINANCE_APPROVED', 'PAID'].includes(c.status))
    .reduce((sum, c) => sum + c.totalAmount, 0);

  return (
    <Stack gap="lg">
      <PageHeader
        title="Expenses & Salary Advances"
        subtitle="Two-step Manager → Finance expense workflow and salary advance disbursement ledger."
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard label="Total Claims" value={claims.length} icon={<Receipt size={18} />} />
        <StatsCard label="Awaiting Action" value={pendingClaims} color="amber" icon={<Clock size={18} />} />
        <StatsCard label="Approved / Paid" value={`$${totalApprovedAmount.toFixed(0)}`} color="teal" icon={<Banknote size={18} />} />
        <StatsCard label="Advance Requests" value={advances.length} color="indigo" icon={<Wallet size={18} />} />
      </SimpleGrid>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="claims">Expense Claims ({claims.length})</Tabs.Tab>
          <Tabs.Tab value="advances">Salary Advances ({advances.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="claims">
          <Stack gap="md">
            <Group gap="sm">
              <TextInput
                placeholder="Search claim #, employee, title..."
                leftSection={<Search size={15} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                w={260}
              />
              <Select
                w={190}
                value={statusFilter}
                onChange={(v) => setStatusFilter(v || 'ALL')}
                data={['ALL', 'SUBMITTED', 'MANAGER_APPROVED', 'FINANCE_APPROVED', 'PAID', 'REJECTED']}
              />
            </Group>

            {claims.length === 0 ? (
              <EmptyState icon={<Receipt size={22} />} title="No expense claims" description="Expense claims submitted by employees appear here." />
            ) : (
              <Table.ScrollContainer minWidth={760}>
                <Table verticalSpacing="sm" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Claim #</Table.Th>
                      <Table.Th>Employee</Table.Th>
                      <Table.Th>Title & Bills</Table.Th>
                      <Table.Th>Total</Table.Th>
                      <Table.Th>Status</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Workflow Actions</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {claims.map((c) => (
                      <Table.Tr key={c._id}>
                        <Table.Td fw={700}>{c.claimNumber}</Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={600}>
                            {c.employeeName}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {c.department}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Button variant="subtle" size="compact-sm" px={0} onClick={() => setInspectClaim(c)}>
                            {c.title} ({c.bills.length} bill{c.bills.length === 1 ? '' : 's'})
                          </Button>
                        </Table.Td>
                        <Table.Td fw={700}>
                          {c.currency} {c.totalAmount.toFixed(2)}
                        </Table.Td>
                        <Table.Td>
                          <StatusBadge status={c.status} />
                        </Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          <Group gap="xs" justify="flex-end">
                            {c.status === 'SUBMITTED' && (
                              <Button
                                size="xs"
                                color="teal"
                                variant="light"
                                leftSection={<Check size={13} />}
                                onClick={() => claimMutation.mutate({ id: c._id, action: 'MANAGER_APPROVE' })}
                              >
                                Step 1: Approve
                              </Button>
                            )}
                            {isFinanceOrOwner && (c.status === 'MANAGER_APPROVED' || c.status === 'SUBMITTED') && (
                              <Button
                                size="xs"
                                color="indigo"
                                variant="light"
                                onClick={() => claimMutation.mutate({ id: c._id, action: 'FINANCE_APPROVE' })}
                              >
                                Step 2: Finance OK
                              </Button>
                            )}
                            {isFinanceOrOwner && c.status === 'FINANCE_APPROVED' && (
                              <Button
                                size="xs"
                                color="teal"
                                onClick={() => claimMutation.mutate({ id: c._id, action: 'MARK_PAID' })}
                              >
                                Mark Paid
                              </Button>
                            )}
                            {['SUBMITTED', 'MANAGER_APPROVED'].includes(c.status) && (
                              <Button
                                size="xs"
                                color="red"
                                variant="subtle"
                                leftSection={<X size={13} />}
                                onClick={() => claimMutation.mutate({ id: c._id, action: 'REJECT' })}
                              >
                                Reject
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
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="advances">
          {advances.length === 0 ? (
            <EmptyState icon={<Wallet size={22} />} title="No salary advances" description="Employee salary advance requests appear here." />
          ) : (
            <Table.ScrollContainer minWidth={720}>
              <Table verticalSpacing="sm" withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Employee</Table.Th>
                    <Table.Th>Amount</Table.Th>
                    <Table.Th>Repayment</Table.Th>
                    <Table.Th>Reason</Table.Th>
                    <Table.Th>Status</Table.Th>
                    {isFinanceOrOwner && <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {advances.map((a) => (
                    <Table.Tr key={a._id}>
                      <Table.Td fw={600}>{a.employeeName}</Table.Td>
                      <Table.Td fw={700}>
                        {a.currency} {a.amount.toFixed(2)}
                      </Table.Td>
                      <Table.Td>
                        {a.repaymentMonths} mo × {a.currency} {a.monthlyInstallment.toFixed(2)}
                      </Table.Td>
                      <Table.Td maw={240}>{a.reason}</Table.Td>
                      <Table.Td>
                        <StatusBadge status={a.status} />
                      </Table.Td>
                      {isFinanceOrOwner && (
                        <Table.Td style={{ textAlign: 'right' }}>
                          <Group gap="xs" justify="flex-end">
                            {a.status === 'PENDING' && (
                              <>
                                <Button size="xs" color="teal" variant="light" onClick={() => advMutation.mutate({ id: a._id, decision: 'APPROVED' })}>
                                  Approve
                                </Button>
                                <Button size="xs" color="red" variant="subtle" onClick={() => advMutation.mutate({ id: a._id, decision: 'REJECTED' })}>
                                  Reject
                                </Button>
                              </>
                            )}
                            {a.status === 'APPROVED' && (
                              <Button size="xs" color="indigo" onClick={() => advMutation.mutate({ id: a._id, decision: 'DISBURSED' })}>
                                Mark Disbursed
                              </Button>
                            )}
                            {a.status === 'DISBURSED' && (
                              <Button size="xs" color="teal" variant="light" onClick={() => advMutation.mutate({ id: a._id, decision: 'SETTLED' })}>
                                Mark Settled
                              </Button>
                            )}
                          </Group>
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

      <Modal
        opened={Boolean(inspectClaim)}
        onClose={() => setInspectClaim(null)}
        title={inspectClaim ? `${inspectClaim.claimNumber} — ${inspectClaim.title}` : ''}
        size="lg"
        centered
      >
        {inspectClaim && (
          <Stack gap="md">
            <Group justify="space-between">
              <Text size="sm">
                Employee: <strong>{inspectClaim.employeeName}</strong> ({inspectClaim.employeeCode})
              </Text>
              <Badge size="lg" color="indigo">
                Total: {inspectClaim.currency} {inspectClaim.totalAmount.toFixed(2)}
              </Badge>
            </Group>
            <Table verticalSpacing="xs" withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th>
                  <Table.Th>Category</Table.Th>
                  <Table.Th>Description</Table.Th>
                  <Table.Th>Amount</Table.Th>
                  <Table.Th>Receipt</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {inspectClaim.bills.map((b, i) => (
                  <Table.Tr key={i}>
                    <Table.Td>{b.billDate}</Table.Td>
                    <Table.Td>{b.category}</Table.Td>
                    <Table.Td>{b.description}</Table.Td>
                    <Table.Td fw={600}>{b.amount.toFixed(2)}</Table.Td>
                    <Table.Td>
                      {b.receiptFileId ? (
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          leftSection={<Download size={12} />}
                          onClick={() => filesApi.triggerDownload(`/files/${b.receiptFileId}/download`, `receipt-${i + 1}`)}
                        >
                          Receipt
                        </Button>
                      ) : (
                        '—'
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
