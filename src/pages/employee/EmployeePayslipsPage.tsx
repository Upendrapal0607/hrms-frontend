import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Receipt, Save } from 'lucide-react';
import { filesApi } from '@/api/files.api';
import { payrollApi } from '@/api/payroll.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';

export function EmployeePayslipsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string | null>('payslips');

  const { data: payslips = [] } = useQuery({
    queryKey: ['my-payslips'],
    queryFn: payrollApi.getMyPayslips,
  });

  const { data: taxData } = useQuery({
    queryKey: ['my-tax-decl'],
    queryFn: payrollApi.getMyTaxDecl,
  });

  const [regimeId, setRegimeId] = useState('default');
  const [sections, setSections] = useState<{ code: string; label: string; declaredAmount: number }[]>([]);

  useEffect(() => {
    if (!taxData) return;
    setRegimeId(taxData.declaration.regimeId);
    setSections(
      taxData.declaration.sections.map((s) => ({
        code: s.code,
        label: s.label,
        declaredAmount: s.declaredAmount,
      })),
    );
  }, [taxData]);

  const saveTaxMutation = useMutation({
    mutationFn: () =>
      payrollApi.upsertMyTaxDecl({
        financialYear: taxData?.declaration.financialYear || '2026-27',
        regimeId,
        sections,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-tax-decl'] });
      notifications.show({ title: 'Tax declaration saved', message: 'Payroll TDS will reflect updated exemptions.', color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Save failed', message: err.message, color: 'red' }),
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="My Payslips & Tax Declarations"
        subtitle="Download released monthly payslip PDFs and declare annual tax-saving investments."
      />

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="payslips">Released Payslips ({payslips.length})</Tabs.Tab>
          <Tabs.Tab value="tax">Tax Declarations</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="payslips">
          {payslips.length === 0 ? (
            <EmptyState
              icon={<Receipt size={22} />}
              title="No payslips released yet"
              description="Once Finance finalizes and marks a monthly payroll run as Paid, your payslip appears here."
            />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
              {payslips.map((p) => (
                <Card key={p.runId} withBorder radius="md" p="lg">
                  <Group justify="space-between" mb="xs">
                    <Badge variant="light" color="indigo">
                      {p.periodLabel}
                    </Badge>
                    <Badge color="teal" variant="dot">
                      Paid
                    </Badge>
                  </Group>
                  <Text size="xs" c="dimmed">
                    Take-Home Net Pay
                  </Text>
                  <Text fw={800} size="1.5rem" mb="sm">
                    {p.currency} {p.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </Text>
                  <Divider mb="sm" />
                  <Group justify="space-between" mb={4}>
                    <Text size="xs" c="dimmed">
                      Gross Pay
                    </Text>
                    <Text size="xs" fw={600}>
                      {p.currency} {p.grossPay.toFixed(2)}
                    </Text>
                  </Group>
                  <Group justify="space-between" mb="md">
                    <Text size="xs" c="dimmed">
                      Deductions & TDS
                    </Text>
                    <Text size="xs" fw={600}>
                      -{p.currency} {p.totalDeductions.toFixed(2)}
                    </Text>
                  </Group>
                  <Button
                    fullWidth
                    variant="light"
                    leftSection={<Download size={15} />}
                    onClick={() =>
                      filesApi.triggerDownload(
                        `/payroll/runs/${p.runId}/payslip/${p.employeeId}/pdf`,
                        `payslip-${p.periodLabel}.pdf`,
                      )
                    }
                  >
                    Download PDF Payslip
                  </Button>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="tax">
          <Card withBorder radius="md" p="lg" maw={620}>
            <Group justify="space-between" mb="md">
              <div>
                <Text fw={700}>Annual Tax Regime & Investment Declarations</Text>
                <Text size="xs" c="dimmed">
                  Financial Year: {taxData?.declaration.financialYear || '2026-27'}
                </Text>
              </div>
              <FileSpreadsheet size={18} />
            </Group>

            <Stack gap="md">
              <Select
                label="Tax Regime"
                value={regimeId}
                onChange={(v) => v && setRegimeId(v)}
                data={(taxData?.regimes || [{ id: 'default', name: 'Standard Regime' }]).map((r) => ({
                  value: r.id,
                  label: r.name,
                }))}
              />

              {sections.map((sec, idx) => (
                <NumberInput
                  key={sec.code}
                  label={`${sec.code} — ${sec.label}`}
                  min={0}
                  value={sec.declaredAmount}
                  onChange={(v) =>
                    setSections((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, declaredAmount: Number(v) || 0 } : s)),
                    )
                  }
                />
              ))}

              <Group justify="flex-end">
                <Button
                  leftSection={<Save size={15} />}
                  loading={saveTaxMutation.isPending}
                  onClick={() => saveTaxMutation.mutate()}
                >
                  Submit Tax Declaration
                </Button>
              </Group>
            </Stack>
          </Card>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
