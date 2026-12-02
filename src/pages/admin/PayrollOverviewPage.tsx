import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Banknote, Calendar, DollarSign, Play, Settings2, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CompItem, payrollApi } from '@/api/payroll.api';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';

export function PayrollOverviewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editComp, setEditComp] = useState<CompItem | null>(null);
  const [annualCtc, setAnnualCtc] = useState(0);

  const { data: overview } = useQuery({
    queryKey: ['payroll-overview'],
    queryFn: payrollApi.getOverview,
  });

  const { data: comps = [] } = useQuery({
    queryKey: ['payroll-comp'],
    queryFn: payrollApi.listComp,
  });

  const saveCompMutation = useMutation({
    mutationFn: () => payrollApi.upsertComp({ employeeId: editComp!.employeeId, annualCtc }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-comp'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-overview'] });
      notifications.show({ title: 'Salary updated', message: 'Compensation breakdown recalculated.', color: 'teal' });
      setEditComp(null);
    },
    onError: (err: Error) => notifications.show({ title: 'Update failed', message: err.message, color: 'red' }),
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Payroll Overview"
        subtitle="Manage compensation structures, monitor readiness warnings, and run monthly payroll."
        actions={
          <Group gap="sm">
            <Button variant="default" leftSection={<Settings2 size={15} />} onClick={() => navigate('/hr/admin/payroll/settings')}>
              Country & Rules
            </Button>
            <Button leftSection={<Play size={15} />} onClick={() => navigate('/hr/admin/payroll/runs')}>
              Payroll Runs
            </Button>
          </Group>
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatsCard
          label="Country Pack"
          value={`${overview?.countryPack || 'IN'} (${overview?.currency || 'USD'})`}
          icon={<Banknote size={18} />}
        />
        <StatsCard label="Pay Day" value={`Day ${overview?.payDay || 1}`} color="indigo" icon={<Calendar size={18} />} />
        <StatsCard
          label="Configured CTC"
          value={`${overview?.configuredCompCount ?? 0} / ${overview?.activeEmployeesCount ?? 0}`}
          color="teal"
          icon={<Users size={18} />}
        />
        <StatsCard
          label="Latest Run Net"
          value={
            overview?.latestRun
              ? `${overview.latestRun.currency} ${overview.latestRun.totalNetPay.toLocaleString()}`
              : 'No Runs'
          }
          color="amber"
          icon={<DollarSign size={18} />}
        />
      </SimpleGrid>

      {(overview?.readinessAlerts || []).length > 0 && (
        <Alert color="amber" icon={<AlertTriangle size={18} />} title="Payroll Readiness Alerts">
          <Stack gap={4}>
            {overview?.readinessAlerts.map((msg, i) => (
              <Text key={i} size="sm">
                • {msg}
              </Text>
            ))}
          </Stack>
        </Alert>
      )}

      <Card withBorder radius="md" p="md">
        <Group justify="space-between" mb="sm">
          <Text fw={700}>Employee Salary Structures (CTC)</Text>
          <Badge variant="light">{comps.length} active employees</Badge>
        </Group>
        <Table.ScrollContainer minWidth={700}>
          <Table verticalSpacing="xs" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Employee</Table.Th>
                <Table.Th>Department</Table.Th>
                <Table.Th>Annual CTC</Table.Th>
                <Table.Th>Monthly Gross</Table.Th>
                <Table.Th>Components</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Action</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {comps.map((c) => (
                <Table.Tr key={c.employeeId}>
                  <Table.Td>
                    <Text fw={600} size="sm">
                      {c.employeeName}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {c.employeeCode}
                    </Text>
                  </Table.Td>
                  <Table.Td>{c.department}</Table.Td>
                  <Table.Td fw={700}>
                    {c.annualCtc > 0 ? `${overview?.currency || 'USD'} ${c.annualCtc.toLocaleString()}` : <StatusBadge status="PENDING" />}
                  </Table.Td>
                  <Table.Td>{c.monthlyGross > 0 ? c.monthlyGross.toLocaleString() : '—'}</Table.Td>
                  <Table.Td>
                    <Group gap={4}>
                      {c.components.map((comp) => (
                        <Badge key={comp.code} size="xs" variant="outline">
                          {comp.code}: {comp.amount.toFixed(0)}
                        </Badge>
                      ))}
                    </Group>
                  </Table.Td>
                  <Table.Td style={{ textAlign: 'right' }}>
                    <Button
                      size="xs"
                      variant="light"
                      onClick={() => {
                        setEditComp(c);
                        setAnnualCtc(c.annualCtc || 75000);
                      }}
                    >
                      {c.annualCtc > 0 ? 'Edit CTC' : 'Set CTC'}
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>

      <Modal
        opened={Boolean(editComp)}
        onClose={() => setEditComp(null)}
        title={`Configure Salary — ${editComp?.employeeName || ''}`}
        centered
      >
        <Stack gap="md">
          <NumberInput
            label={`Annual CTC (${overview?.currency || 'USD'})`}
            min={0}
            step={1000}
            value={annualCtc}
            onChange={(v) => setAnnualCtc(Number(v) || 0)}
            required
          />
          <Text size="xs" c="dimmed">
            Salary components (Basic, HRA, Allowances) will be calculated automatically using your active Payroll Settings formulas.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setEditComp(null)}>
              Cancel
            </Button>
            <Button loading={saveCompMutation.isPending} onClick={() => saveCompMutation.mutate()}>
              Save Structure
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
