import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe2, Save } from 'lucide-react';
import { payrollApi } from '@/api/payroll.api';
import { settingsApi } from '@/api/settings.api';
import { PageHeader } from '@/components/PageHeader';

const COUNTRY_PACKS = [
  { value: 'IN', label: 'India (INR · EPF / PT / TDS)' },
  { value: 'US', label: 'United States (USD · FICA / Federal Tax)' },
  { value: 'GB', label: 'United Kingdom (GBP · PAYE / NI)' },
  { value: 'AE', label: 'UAE (AED · Basic/Housing/Transport · 0% Tax)' },
  { value: 'SA', label: 'Saudi Arabia (SAR · GOSI)' },
  { value: 'SG', label: 'Singapore (SGD · CPF / IRAS)' },
  { value: 'ES', label: 'Spain (EUR · Seguridad Social / IRPF)' },
  { value: 'CUSTOM', label: 'Custom Rules' },
];

export function PayrollSettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ['company-settings'],
    queryFn: settingsApi.getAll,
  });

  const [pack, setPack] = useState('IN');
  const [currency, setCurrency] = useState('INR');
  const [payDay, setPayDay] = useState(1);
  const [dockAbsences, setDockAbsences] = useState(true);
  const [components, setComponents] = useState<
    { code: string; name: string; kind: string; formula: string; active: boolean }[]
  >([]);
  const [statutory, setStatutory] = useState<
    { code: string; name: string; employeeFormula: string; employerFormula: string; active: boolean }[]
  >([]);
  const [taxRegimes, setTaxRegimes] = useState<
    { id: string; name: string; standardDeduction: number; slabs: { from: number; to: number | null; ratePercent: number }[] }[]
  >([]);
  const [taxMethod, setTaxMethod] = useState('INDIA_TDS');

  useEffect(() => {
    const p = settings?.payroll as Record<string, unknown> | undefined;
    if (!p) return;
    setPack(String(p.countryPack || 'IN'));
    setCurrency(String(p.currency || 'USD'));
    setPayDay(Number(p.payDay || 1));
    setDockAbsences(Boolean(p.dockPayForAbsences ?? true));
    setTaxMethod(String(p.taxMethod || 'INDIA_TDS'));
    setComponents((p.components as typeof components) || []);
    setStatutory((p.statutory as typeof statutory) || []);
    setTaxRegimes((p.taxRegimes as typeof taxRegimes) || []);
  }, [settings]);

  const applyPreset = async (code: string) => {
    setPack(code);
    try {
      const preset = await payrollApi.getCountryPack(code);
      if (preset.currency) setCurrency(String(preset.currency));
      if (preset.taxMethod) setTaxMethod(String(preset.taxMethod));
      if (preset.components) setComponents(preset.components as typeof components);
      if (preset.statutory) setStatutory(preset.statutory as typeof statutory);
      if (preset.taxRegimes) setTaxRegimes(preset.taxRegimes as typeof taxRegimes);
      notifications.show({ title: `Loaded ${code} Pack`, message: 'Click Save Payroll Config to persist.', color: 'indigo' });
    } catch (err) {
      notifications.show({ title: 'Could not load pack', message: String(err), color: 'red' });
    }
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      settingsApi.updateSection('payroll', {
        countryPack: pack,
        currency,
        payDay,
        dockPayForAbsences: dockAbsences,
        taxMethod,
        components,
        statutory,
        taxRegimes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-settings'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-overview'] });
      notifications.show({ title: 'Payroll rules saved', message: 'Country pack & formulas updated.', color: 'teal' });
    },
    onError: (err: Error) => notifications.show({ title: 'Save failed', message: err.message, color: 'red' }),
  });

  return (
    <Stack gap="lg">
      <PageHeader
        title="Payroll Settings & Country Packs"
        subtitle="Switch country presets (IN/US/UK/UAE/KSA/SG/ES), inspect formula rules, and configure pay cycle cutoffs."
        actions={
          <Button leftSection={<Save size={15} />} loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            Save Payroll Config
          </Button>
        }
      />

      <Card withBorder radius="md" p="lg">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <Select
            label="Country Pack Preset"
            leftSection={<Globe2 size={15} />}
            value={pack}
            onChange={(v) => v && applyPreset(v)}
            data={COUNTRY_PACKS}
          />
          <NumberInput label="Pay Day of Month" min={1} max={31} value={payDay} onChange={(v) => setPayDay(Number(v) || 1)} />
          <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 6 }}>
            <Switch
              label="Dock pay for absent / LOP days"
              checked={dockAbsences}
              onChange={(e) => setDockAbsences(e.currentTarget.checked)}
            />
          </div>
        </SimpleGrid>
      </Card>

      <Card withBorder radius="md" p="md">
        <Group justify="space-between" mb="sm">
          <Text fw={700}>Salary Components ({currency})</Text>
          <Badge variant="light">Formula Engine</Badge>
        </Group>
        <Table verticalSpacing="xs" withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Code</Table.Th>
              <Table.Th>Name</Table.Th>
              <Table.Th>Kind</Table.Th>
              <Table.Th>Formula Expression</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {components.map((c) => (
              <Table.Tr key={c.code}>
                <Table.Td fw={700}>{c.code}</Table.Td>
                <Table.Td>{c.name}</Table.Td>
                <Table.Td>
                  <Badge size="xs" color={c.kind === 'EARNING' ? 'teal' : 'amber'}>
                    {c.kind}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <code>{c.formula}</code>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Card withBorder radius="md" p="md">
          <Text fw={700} mb="sm">
            Statutory Deductions
          </Text>
          {statutory.length === 0 ? (
            <Text size="sm" c="dimmed">
              No statutory deductions in this country pack.
            </Text>
          ) : (
            <Table verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Rule</Table.Th>
                  <Table.Th>Employee Formula</Table.Th>
                  <Table.Th>Employer</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {statutory.map((s) => (
                  <Table.Tr key={s.code}>
                    <Table.Td fw={600}>{s.name}</Table.Td>
                    <Table.Td>
                      <code>{s.employeeFormula}</code>
                    </Table.Td>
                    <Table.Td>
                      <code>{s.employerFormula}</code>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Card>

        <Card withBorder radius="md" p="md">
          <Text fw={700} mb="sm">
            Income Tax Regimes ({taxMethod})
          </Text>
          {taxRegimes.length === 0 ? (
            <Text size="sm" c="dimmed">
              No progressive income tax slabs configured.
            </Text>
          ) : (
            <Stack gap="sm">
              {taxRegimes.map((r) => (
                <div key={r.id}>
                  <Text fw={600} size="sm">
                    {r.name} (Std Ded: {currency} {r.standardDeduction.toLocaleString()})
                  </Text>
                  <Group gap={4} mt={4} wrap="wrap">
                    {r.slabs.map((sl, i) => (
                      <Badge key={i} size="xs" variant="outline">
                        {sl.from.toLocaleString()}–{sl.to ? sl.to.toLocaleString() : '∞'}: {sl.ratePercent}%
                      </Badge>
                    ))}
                  </Group>
                </div>
              ))}
            </Stack>
          )}
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
