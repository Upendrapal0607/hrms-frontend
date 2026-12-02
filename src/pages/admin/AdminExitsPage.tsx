import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, Check, Download, UserMinus } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { ExitCaseItem, exitsApi } from '@/api/talent.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';

export function AdminExitsPage() {
  const queryClient = useQueryClient();

  const [approveItem, setApproveItem] = useState<ExitCaseItem | null>(null);
  const [lwd, setLwd] = useState('');

  const [clearItem, setClearItem] = useState<ExitCaseItem | null>(null);

  const [settleItem, setSettleItem] = useState<ExitCaseItem | null>(null);
  const [unpaidDays, setUnpaidDays] = useState(15);
  const [leaveDays, setLeaveDays] = useState(5);
  const [bonusAmt, setBonusAmt] = useState(0);
  const [shortfallAmt, setShortfallAmt] = useState(0);
  const [assetRec, setAssetRec] = useState(0);
  const [deactivate, setDeactivate] = useState(true);

  const { data: exits = [] } = useQuery({
    queryKey: ['admin-exits'],
    queryFn: exitsApi.list,
  });

  const approveMutation = useMutation({
    mutationFn: () => exitsApi.approve(approveItem!._id, lwd),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-exits'] });
      notifications.show({ title: 'Exit approved', message: 'Clearance checklist activated.', color: 'teal' });
      setApproveItem(null);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, itemIndex, cleared }: { id: string; itemIndex: number; cleared: boolean }) =>
      exitsApi.toggleClearance(id, itemIndex, cleared),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-exits'] });
      setClearItem(updated);
    },
  });

  const settleMutation = useMutation({
    mutationFn: () =>
      exitsApi.settle(settleItem!._id, {
        unpaidSalaryDays: unpaidDays,
        leaveEncashmentDays: leaveDays,
        bonusOrReimbursement: bonusAmt,
        noticeShortfallRecovery: shortfallAmt,
        assetRecovery: assetRec,
        deactivateEmployee: deactivate,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-exits'] });
      notifications.show({ title: 'F&F Settled', message: 'Settlement statement PDF is ready.', color: 'teal' });
      setSettleItem(null);
    },
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Exits & Full & Final (F&F) Settlement"
        subtitle="Manage employee resignations, department clearance checklists, and F&F payout PDFs."
      />

      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
        <StatsCard label="Total Exit Cases" value={exits.length} icon={<UserMinus size={18} />} />
        <StatsCard
          label="In Clearance"
          value={exits.filter((e) => ['SUBMITTED', 'APPROVED', 'CLEARANCE'].includes(e.status)).length}
          color="amber"
          icon={<Check size={18} />}
        />
        <StatsCard label="Settled" value={exits.filter((e) => e.status === 'SETTLED').length} color="teal" icon={<Calculator size={18} />} />
      </SimpleGrid>

      {exits.length === 0 ? (
        <EmptyState icon={<UserMinus size={22} />} title="No exit cases" description="Employee resignations and offboarding workflows appear here." />
      ) : (
        <Table.ScrollContainer minWidth={760}>
          <Table verticalSpacing="sm" highlightOnHover withTableBorder>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Employee</Table.Th>
                <Table.Th>Resignation / LWD</Table.Th>
                <Table.Th>Clearance</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Net F&F</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {exits.map((ex) => {
                const cleared = ex.clearanceChecklist.filter((c) => c.cleared).length;
                return (
                  <Table.Tr key={ex._id}>
                    <Table.Td>
                      <Text fw={600} size="sm">
                        {ex.employeeName}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {ex.employeeCode} · {ex.department}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      {ex.resignationDate} → <strong>{ex.lastWorkingDay}</strong>
                    </Table.Td>
                    <Table.Td>
                      <Button size="compact-xs" variant="subtle" onClick={() => setClearItem(ex)}>
                        {cleared}/{ex.clearanceChecklist.length} cleared
                      </Button>
                    </Table.Td>
                    <Table.Td>
                      <StatusBadge status={ex.status} />
                    </Table.Td>
                    <Table.Td fw={700}>{ex.settlement ? ex.settlement.netSettlementAmount.toFixed(2) : '—'}</Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Group gap="xs" justify="flex-end">
                        {ex.status === 'SUBMITTED' && (
                          <Button
                            size="xs"
                            color="teal"
                            variant="light"
                            onClick={() => {
                              setApproveItem(ex);
                              setLwd(ex.lastWorkingDay);
                            }}
                          >
                            Approve & Confirm LWD
                          </Button>
                        )}
                        {['APPROVED', 'CLEARANCE'].includes(ex.status) && (
                          <Button
                            size="xs"
                            color="indigo"
                            leftSection={<Calculator size={13} />}
                            onClick={() => setSettleItem(ex)}
                          >
                            Calculate F&F
                          </Button>
                        )}
                        {ex.status === 'SETTLED' && (
                          <Button
                            size="xs"
                            variant="light"
                            leftSection={<Download size={13} />}
                            onClick={() => filesApi.triggerDownload(`/exits/${ex._id}/settlement-pdf`, `fnf-${ex.employeeCode}.pdf`)}
                          >
                            F&F PDF
                          </Button>
                        )}
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      <Modal opened={Boolean(approveItem)} onClose={() => setApproveItem(null)} title="Confirm Last Working Day" centered>
        <Stack gap="md">
          <TextInput label="Final Last Working Day" type="date" value={lwd} onChange={(e) => setLwd(e.currentTarget.value)} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setApproveItem(null)}>
              Cancel
            </Button>
            <Button loading={approveMutation.isPending} onClick={() => approveMutation.mutate()}>
              Approve & Move to Clearance
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={Boolean(clearItem)}
        onClose={() => setClearItem(null)}
        title={`Clearance Checklist — ${clearItem?.employeeName || ''}`}
        size="md"
        centered
      >
        {clearItem && (
          <Stack gap="sm">
            {clearItem.clearanceChecklist.map((c, idx) => (
              <Card key={idx} withBorder p="sm" radius="md">
                <Checkbox
                  label={
                    <div>
                      <Badge size="xs" mr={6}>
                        {c.department}
                      </Badge>
                      <Text span size="sm" fw={500}>
                        {c.item}
                      </Text>
                      {c.clearedBy && (
                        <Text size="xs" c="dimmed">
                          Cleared by {c.clearedBy}
                        </Text>
                      )}
                    </div>
                  }
                  checked={c.cleared}
                  onChange={(e) =>
                    toggleMutation.mutate({ id: clearItem._id, itemIndex: idx, cleared: e.currentTarget.checked })
                  }
                />
              </Card>
            ))}
          </Stack>
        )}
      </Modal>

      <Modal
        opened={Boolean(settleItem)}
        onClose={() => setSettleItem(null)}
        title={`Calculate F&F Settlement — ${settleItem?.employeeName || ''}`}
        centered
      >
        <Stack gap="sm">
          <Group grow>
            <NumberInput label="Unpaid Salary Days" min={0} value={unpaidDays} onChange={(v) => setUnpaidDays(Number(v) || 0)} />
            <NumberInput label="Leave Encashment Days" min={0} value={leaveDays} onChange={(v) => setLeaveDays(Number(v) || 0)} />
          </Group>
          <Group grow>
            <NumberInput label="Bonus / Expense Credits" min={0} value={bonusAmt} onChange={(v) => setBonusAmt(Number(v) || 0)} />
            <NumberInput label="Notice Shortfall Recovery" min={0} value={shortfallAmt} onChange={(v) => setShortfallAmt(Number(v) || 0)} />
          </Group>
          <NumberInput label="Unreturned Asset Recovery" min={0} value={assetRec} onChange={(v) => setAssetRec(Number(v) || 0)} />
          <Switch label="Deactivate employee profile upon settlement" checked={deactivate} onChange={(e) => setDeactivate(e.currentTarget.checked)} />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setSettleItem(null)}>
              Cancel
            </Button>
            <Button loading={settleMutation.isPending} onClick={() => settleMutation.mutate()}>
              Finalize F&F Settlement
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
