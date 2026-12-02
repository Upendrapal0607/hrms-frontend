import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Lock, Play, Plus, RefreshCw } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { PayrollRun, payrollApi } from '@/api/payroll.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export function PayrollRunsPage() {
  const { user } = useAuth();
  const isFinanceOrOwner = user ? ['SYSTEM_ADMIN', 'OWNER', 'FINANCE'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  // One-off adjustment modal
  const [oneOffEmpId, setOneOffEmpId] = useState<string | null>(null);
  const [oneOffTitle, setOneOffTitle] = useState('');
  const [oneOffKind, setOneOffKind] = useState<'BONUS' | 'DEDUCTION'>('BONUS');
  const [oneOffAmount, setOneOffAmount] = useState(0);

  const { data: runs = [] } = useQuery({
    queryKey: ['payroll-runs'],
    queryFn: payrollApi.listRuns,
  });

  const activeRun: PayrollRun | null =
    runs.find((r) => r._id === selectedRunId) || runs[0] || null;

  const generateMutation = useMutation({
    mutationFn: () => payrollApi.createRun(Number(year), Number(month)),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
      setSelectedRunId(created._id);
      notifications.show({
        title: `Run ${created.periodLabel} ready`,
        message: `Calculated ${created.items.length} employee payslips.`,
        color: 'teal',
      });
    },
    onError: (err: Error) => notifications.show({ title: 'Run failed', message: err.message, color: 'red' }),
  });

  const lockMutation = useMutation({
    mutationFn: payrollApi.lockRun,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
      notifications.show({ title: `${updated.periodLabel} Locked`, message: 'Ready for payout & CSV export.', color: 'indigo' });
    },
    onError: (err: Error) => notifications.show({ title: 'Lock failed', message: err.message, color: 'red' }),
  });

  const payMutation = useMutation({
    mutationFn: payrollApi.markPaid,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
      notifications.show({ title: `${updated.periodLabel} Paid`, message: 'Payslips released to employees!', color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Payment failed', message: err.message, color: 'red' }),
  });

  const oneOffMutation = useMutation({
    mutationFn: () =>
      payrollApi.addOneOff(activeRun!._id, {
        employeeId: oneOffEmpId!,
        title: oneOffTitle,
        kind: oneOffKind,
        amount: oneOffAmount,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
      notifications.show({ title: 'Adjustment added', message: 'Payroll totals recalculated.', color: 'teal' });
      setOneOffEmpId(null);
      setOneOffTitle('');
      setOneOffAmount(0);
    },
    onError: (err: Error) => notifications.show({ title: 'Failed', message: err.message, color: 'red' }),
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Payroll Runs"
        subtitle="Calculate Draft runs, inspect LOP & variance warnings, add bonuses, lock, release payslips, and export bank CSV."
        actions={
          <Group gap="sm">
            <Select w={95} value={year} onChange={(v) => v && setYear(v)} data={['2025', '2026', '2027']} />
            <Select
              w={115}
              value={month}
              onChange={(v) => v && setMonth(v)}
              data={Array.from({ length: 12 }, (_, idx) => ({
                value: String(idx + 1),
                label: new Date(2026, idx, 1).toLocaleString('en-US', { month: 'short' }),
              }))}
            />
            <Button
              leftSection={<Play size={15} />}
              loading={generateMutation.isPending}
              onClick={() => generateMutation.mutate()}
            >
              Run / Refresh Draft
            </Button>
          </Group>
        }
      />

      {runs.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 size={22} />}
          title="No payroll runs generated yet"
          description="Select a year and month above, then click Run / Refresh Draft to compute salaries."
        />
      ) : (
        <Stack gap="md">
          <Group gap="xs" wrap="wrap">
            {runs.map((r) => (
              <Button
                key={r._id}
                variant={activeRun?._id === r._id ? 'filled' : 'default'}
                size="sm"
                onClick={() => setSelectedRunId(r._id)}
              >
                {r.periodLabel} · {r.status}
              </Button>
            ))}
          </Group>

          {activeRun && (
            <Stack gap="md">
              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
                <StatsCard
                  label="Gross Pay"
                  value={`${activeRun.currency} ${activeRun.totalGross.toLocaleString()}`}
                  icon={<CheckCircle2 size={18} />}
                />
                <StatsCard
                  label="Deductions & Tax"
                  value={`${activeRun.currency} ${activeRun.totalDeductions.toLocaleString()}`}
                  color="amber"
                  icon={<AlertCircle size={18} />}
                />
                <StatsCard
                  label="Net Payout"
                  value={`${activeRun.currency} ${activeRun.totalNetPay.toLocaleString()}`}
                  color="teal"
                  icon={<CheckCircle2 size={18} />}
                />
                <StatsCard
                  label="Run Status"
                  value={activeRun.status}
                  color={activeRun.status === 'PAID' ? 'teal' : activeRun.status === 'LOCKED' ? 'indigo' : 'amber'}
                  icon={<Lock size={18} />}
                />
              </SimpleGrid>

              <Card withBorder radius="md" p="md">
                <Group justify="space-between" wrap="wrap">
                  <Group gap="xs">
                    <StatusBadge status={activeRun.status} />
                    <Badge color={activeRun.attendanceLocked ? 'teal' : 'amber'} variant="light">
                      {activeRun.attendanceLocked ? 'Attendance Locked' : 'Attendance Unlocked Warning'}
                    </Badge>
                    <Text size="xs" c="dimmed">
                      Pack: {activeRun.countryPack} · Created by {activeRun.createdByName}
                    </Text>
                  </Group>
                  <Group gap="xs">
                    {activeRun.status === 'DRAFT' && (
                      <>
                        <Button
                          size="xs"
                          variant="default"
                          leftSection={<RefreshCw size={14} />}
                          onClick={() => generateMutation.mutate()}
                        >
                          Recalculate
                        </Button>
                        <Button
                          size="xs"
                          color="indigo"
                          leftSection={<Lock size={14} />}
                          loading={lockMutation.isPending}
                          onClick={() => lockMutation.mutate(activeRun._id)}
                        >
                          Lock Run
                        </Button>
                      </>
                    )}
                    {isFinanceOrOwner && activeRun.status === 'LOCKED' && (
                      <Button
                        size="xs"
                        color="teal"
                        leftSection={<CheckCircle2 size={14} />}
                        loading={payMutation.isPending}
                        onClick={() => payMutation.mutate(activeRun._id)}
                      >
                        Mark Paid & Release Payslips
                      </Button>
                    )}
                    <Button
                      size="xs"
                      variant="light"
                      leftSection={<FileSpreadsheet size={14} />}
                      onClick={() =>
                        filesApi.triggerDownload(`/payroll/runs/${activeRun._id}/bank-csv`, `bank-payout-${activeRun.periodLabel}.csv`)
                      }
                    >
                      Bank CSV
                    </Button>
                  </Group>
                </Group>
              </Card>

              {activeRun.warnings.length > 0 && (
                <Alert color="amber" icon={<AlertCircle size={18} />} title={`Run Diagnostics (${activeRun.warnings.length})`}>
                  <Stack gap={2}>
                    {activeRun.warnings.slice(0, 6).map((w, i) => (
                      <Text key={i} size="xs">
                        [{w.severity}] {w.employeeName} ({w.employeeCode}): {w.message}
                      </Text>
                    ))}
                  </Stack>
                </Alert>
              )}

              <Table.ScrollContainer minWidth={820}>
                <Table verticalSpacing="xs" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Employee</Table.Th>
                      <Table.Th>Paid / LOP</Table.Th>
                      <Table.Th>Gross</Table.Th>
                      <Table.Th>TDS + Stat + EMI</Table.Th>
                      <Table.Th>Net Pay</Table.Th>
                      <Table.Th>MoM Change</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {activeRun.items.map((item) => (
                      <Table.Tr key={item.employeeId}>
                        <Table.Td>
                          <Text fw={600} size="sm">
                            {item.employeeName}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {item.employeeCode} · {item.department}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          {item.paidDays}/{item.workingDays} {item.lopDays > 0 ? `(${item.lopDays} LOP)` : ''}
                        </Table.Td>
                        <Table.Td>{item.grossPay.toFixed(2)}</Table.Td>
                        <Table.Td>{item.totalDeductions.toFixed(2)}</Table.Td>
                        <Table.Td fw={700}>
                          {activeRun.currency} {item.netPay.toFixed(2)}
                        </Table.Td>
                        <Table.Td>
                          {item.varianceAmount === 0 ? (
                            '—'
                          ) : (
                            <Badge color={item.varianceAmount > 0 ? 'teal' : 'amber'} variant="light" size="xs">
                              {item.varianceAmount > 0 ? '+' : ''}
                              {item.varianceAmount.toFixed(2)}
                            </Badge>
                          )}
                        </Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          <Group gap="xs" justify="flex-end">
                            {activeRun.status === 'DRAFT' && (
                              <Button
                                size="compact-xs"
                                variant="subtle"
                                leftSection={<Plus size={12} />}
                                onClick={() => setOneOffEmpId(item.employeeId)}
                              >
                                Bonus/Ded
                              </Button>
                            )}
                            <Button
                              size="compact-xs"
                              variant="light"
                              leftSection={<Download size={12} />}
                              onClick={() =>
                                filesApi.triggerDownload(
                                  `/payroll/runs/${activeRun._id}/payslip/${item.employeeId}/pdf`,
                                  `payslip-${activeRun.periodLabel}-${item.employeeCode}.pdf`,
                                )
                              }
                            >
                              PDF
                            </Button>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Stack>
          )}
        </Stack>
      )}

      <Modal
        opened={Boolean(oneOffEmpId)}
        onClose={() => setOneOffEmpId(null)}
        title="Add One-Off Bonus or Deduction"
        centered
      >
        <Stack gap="md">
          <Select
            label="Adjustment Type"
            value={oneOffKind}
            onChange={(v) => setOneOffKind((v as 'BONUS' | 'DEDUCTION') || 'BONUS')}
            data={[
              { value: 'BONUS', label: 'Bonus / Spot Award (+)' },
              { value: 'DEDUCTION', label: 'One-Off Deduction (-)' },
            ]}
          />
          <TextInput label="Description" placeholder="Spot Award / Relocation" value={oneOffTitle} onChange={(e) => setOneOffTitle(e.currentTarget.value)} required />
          <NumberInput label="Amount" min={1} value={oneOffAmount} onChange={(v) => setOneOffAmount(Number(v) || 0)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setOneOffEmpId(null)}>
              Cancel
            </Button>
            <Button
              loading={oneOffMutation.isPending}
              disabled={!oneOffTitle.trim() || oneOffAmount <= 0}
              onClick={() => oneOffMutation.mutate()}
            >
              Apply Adjustment
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
