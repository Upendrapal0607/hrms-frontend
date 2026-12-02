import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  FileInput,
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
import { Plus, Receipt, Trash2, Wallet } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { ExpenseBillLine, expensesApi } from '@/api/ops.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

interface DraftBillLine extends ExpenseBillLine {
  file?: File | null;
}

export function EmployeeExpensesPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string | null>('claims');

  // Claim modal
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimTitle, setClaimTitle] = useState('');
  const [bills, setBills] = useState<DraftBillLine[]>([
    {
      billDate: new Date().toISOString().slice(0, 10),
      category: 'TRAVEL',
      description: '',
      amount: 0,
      file: null,
    },
  ]);

  // Advance modal
  const [advOpen, setAdvOpen] = useState(false);
  const [advAmount, setAdvAmount] = useState(500);
  const [advMonths, setAdvMonths] = useState(3);
  const [advReason, setAdvReason] = useState('');

  const { data } = useQuery({
    queryKey: ['my-expenses'],
    queryFn: expensesApi.getMy,
  });

  const submitClaimMutation = useMutation({
    mutationFn: async () => {
      const resolvedBills: ExpenseBillLine[] = [];
      for (const line of bills) {
        let receiptFileId: string | null = null;
        if (line.file) {
          const uploaded = await filesApi.upload(line.file);
          receiptFileId = uploaded.id;
        }
        resolvedBills.push({
          billDate: line.billDate,
          category: line.category,
          description: line.description,
          amount: Number(line.amount),
          receiptFileId,
        });
      }
      return expensesApi.submitClaim({ title: claimTitle, currency: 'USD', bills: resolvedBills });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['my-expenses'] });
      notifications.show({ title: `Claim ${created.claimNumber} submitted`, message: 'Routed to your manager.', color: 'teal' });
      setClaimOpen(false);
      setClaimTitle('');
      setBills([{ billDate: new Date().toISOString().slice(0, 10), category: 'TRAVEL', description: '', amount: 0, file: null }]);
    },
    onError: (err: Error) => notifications.show({ title: 'Could not submit', message: err.message, color: 'red' }),
  });

  const advMutation = useMutation({
    mutationFn: () =>
      expensesApi.requestAdvance({ amount: advAmount, currency: 'USD', reason: advReason, repaymentMonths: advMonths }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-expenses'] });
      notifications.show({ title: 'Advance requested', message: 'Sent to Finance for approval.', color: 'teal' });
      setAdvOpen(false);
      setAdvReason('');
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  const addBillRow = () =>
    setBills((prev) => [
      ...prev,
      { billDate: new Date().toISOString().slice(0, 10), category: 'MEALS', description: '', amount: 0, file: null },
    ]);

  const updateBill = (idx: number, patch: Partial<DraftBillLine>) =>
    setBills((prev) => prev.map((b, i) => (i === idx ? { ...b, ...patch } : b)));

  const removeBill = (idx: number) =>
    setBills((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));

  const draftTotal = bills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const claims = data?.claims || [];
  const advances = data?.advances || [];

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Expenses & Advances"
        subtitle="Submit itemized expense claims with receipts and track two-step Manager → Finance payouts."
        actions={
          <Group gap="sm">
            <Button variant="light" leftSection={<Wallet size={15} />} onClick={() => setAdvOpen(true)}>
              Request Advance
            </Button>
            <Button leftSection={<Plus size={16} />} onClick={() => setClaimOpen(true)}>
              New Expense Claim
            </Button>
          </Group>
        }
      />

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="claims">Expense Claims ({claims.length})</Tabs.Tab>
          <Tabs.Tab value="advances">Salary Advances ({advances.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="claims">
          {claims.length === 0 ? (
            <EmptyState
              icon={<Receipt size={22} />}
              title="No expense claims submitted"
              description="Bundle multiple travel, meal, or software bills into a single claim."
            />
          ) : (
            <Table.ScrollContainer minWidth={600}>
              <Table verticalSpacing="sm" withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Claim #</Table.Th>
                    <Table.Th>Title</Table.Th>
                    <Table.Th>Bills</Table.Th>
                    <Table.Th>Total</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Submitted</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {claims.map((c) => (
                    <Table.Tr key={c._id}>
                      <Table.Td fw={700}>{c.claimNumber}</Table.Td>
                      <Table.Td>{c.title}</Table.Td>
                      <Table.Td>{c.bills.length} item(s)</Table.Td>
                      <Table.Td fw={700}>
                        {c.currency} {c.totalAmount.toFixed(2)}
                      </Table.Td>
                      <Table.Td>
                        <StatusBadge status={c.status} />
                      </Table.Td>
                      <Table.Td>{new Date(c.createdAt).toLocaleDateString()}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="advances">
          {advances.length === 0 ? (
            <EmptyState icon={<Wallet size={22} />} title="No salary advances" description="Request a salary advance with monthly payroll installments." />
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {advances.map((a) => (
                <Card key={a._id} withBorder radius="md" p="lg">
                  <Group justify="space-between" mb="xs">
                    <Text fw={700} size="lg">
                      {a.currency} {a.amount.toFixed(2)}
                    </Text>
                    <StatusBadge status={a.status} />
                  </Group>
                  <Text size="sm" mb="xs">
                    {a.reason}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {a.repaymentMonths} monthly installments of {a.currency} {a.monthlyInstallment.toFixed(2)} · Balance:{' '}
                    {a.currency} {a.remainingBalance.toFixed(2)}
                  </Text>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal opened={claimOpen} onClose={() => setClaimOpen(false)} title="Submit Multi-Bill Expense Claim" size="xl" centered>
        <Stack gap="md">
          <Group justify="space-between" align="flex-end">
            <TextInput
              style={{ flex: 1 }}
              label="Claim Title"
              placeholder="Client Summit Trip — April"
              value={claimTitle}
              onChange={(e) => setClaimTitle(e.currentTarget.value)}
              required
            />
            <Badge size="xl" variant="light" color="indigo">
              Total: USD {draftTotal.toFixed(2)}
            </Badge>
          </Group>

          {bills.map((b, idx) => (
            <Card key={idx} withBorder p="sm" radius="md">
              <Group gap="xs" align="flex-end" wrap="wrap">
                <TextInput
                  label="Date"
                  type="date"
                  w={135}
                  value={b.billDate}
                  onChange={(e) => updateBill(idx, { billDate: e.currentTarget.value })}
                />
                <Select
                  label="Category"
                  w={140}
                  value={b.category}
                  onChange={(v) => updateBill(idx, { category: (v as ExpenseBillLine['category']) || 'OTHER' })}
                  data={['TRAVEL', 'MEALS', 'LODGING', 'EQUIPMENT', 'SOFTWARE', 'TRAINING', 'OTHER']}
                />
                <TextInput
                  label="Description"
                  style={{ flex: 1, minWidth: 160 }}
                  value={b.description}
                  onChange={(e) => updateBill(idx, { description: e.currentTarget.value })}
                />
                <NumberInput
                  label="Amount"
                  w={110}
                  min={0}
                  value={b.amount}
                  onChange={(v) => updateBill(idx, { amount: Number(v) || 0 })}
                />
                <FileInput
                  label="Receipt"
                  w={140}
                  placeholder="Attach"
                  value={b.file || null}
                  onChange={(f) => updateBill(idx, { file: f })}
                />
                <ActionIcon color="red" variant="subtle" onClick={() => removeBill(idx)} aria-label="Remove bill">
                  <Trash2 size={16} />
                </ActionIcon>
              </Group>
            </Card>
          ))}

          <Group justify="space-between">
            <Button variant="light" size="xs" leftSection={<Plus size={14} />} onClick={addBillRow}>
              Add Another Bill Line
            </Button>
            <Group gap="sm">
              <Button variant="default" onClick={() => setClaimOpen(false)}>
                Cancel
              </Button>
              <Button
                loading={submitClaimMutation.isPending}
                disabled={!claimTitle.trim() || draftTotal <= 0}
                onClick={() => submitClaimMutation.mutate()}
              >
                Submit Claim
              </Button>
            </Group>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={advOpen} onClose={() => setAdvOpen(false)} title="Request Salary Advance" centered>
        <Stack gap="md">
          <Group grow>
            <NumberInput label="Amount (USD)" min={50} value={advAmount} onChange={(v) => setAdvAmount(Number(v) || 0)} />
            <NumberInput label="Repayment Months" min={1} max={36} value={advMonths} onChange={(v) => setAdvMonths(Number(v) || 1)} />
          </Group>
          <Text size="xs" c="dimmed">
            Estimated monthly deduction: <strong>USD {(advAmount / Math.max(1, advMonths)).toFixed(2)}</strong> / month
          </Text>
          <Textarea label="Reason" value={advReason} onChange={(e) => setAdvReason(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setAdvOpen(false)}>
              Cancel
            </Button>
            <Button loading={advMutation.isPending} disabled={advReason.trim().length < 4 || advAmount <= 0} onClick={() => advMutation.mutate()}>
              Submit Request
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
