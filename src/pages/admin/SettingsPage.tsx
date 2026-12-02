import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  Divider,
  Group,
  NumberInput,
  Radio,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Switch,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { settingsApi } from '@/api/settings.api';
import { PageHeader } from '@/components/PageHeader';

const WEEKDAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export function SettingsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.getAll,
  });
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: settingsApi.listDepartments,
  });
  const { data: designations = [] } = useQuery({
    queryKey: ['designations'],
    queryFn: settingsApi.listDesignations,
  });

  const [company, setCompany] = useState<any>(null);
  const [expenses, setExpenses] = useState<any>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [letters, setLetters] = useState<any>(null);
  const [exitCfg, setExitCfg] = useState<any>(null);
  const [hiring, setHiring] = useState<any>(null);
  const [perf, setPerf] = useState<any>(null);

  const [newDept, setNewDept] = useState('');
  const [newDesig, setNewDesig] = useState('');
  const [newExitReason, setNewExitReason] = useState('');
  const [newStage, setNewStage] = useState('');
  const [newRejectReason, setNewRejectReason] = useState('');

  useEffect(() => {
    if (settings) {
      setCompany(settings.company);
      setExpenses(settings.expenses);
      setAssets(settings.assets || []);
      setLetters(settings.letters);
      setExitCfg(settings.exit);
      setHiring(settings.hiring);
      setPerf(settings.performance);
    }
  }, [settings]);

  const saveSection = useMutation({
    mutationFn: ({ section, payload }: { section: string; payload: unknown }) =>
      settingsApi.updateSection(section, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      notifications.show({
        title: 'Settings saved',
        message: `Updated ${vars.section} settings.`,
        color: 'teal',
      });
    },
    onError: (err: any) => {
      notifications.show({
        title: 'Save failed',
        message: err?.response?.data?.message || 'Unable to save settings',
        color: 'red',
      });
    },
  });

  const addDeptMut = useMutation({
    mutationFn: (name: string) => settingsApi.addDepartment(name),
    onSuccess: () => {
      setNewDept('');
      qc.invalidateQueries({ queryKey: ['departments'] });
    },
  });

  const delDeptMut = useMutation({
    mutationFn: (id: string) => settingsApi.deleteDepartment(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['departments'] }),
  });

  const addDesigMut = useMutation({
    mutationFn: (name: string) => settingsApi.addDesignation(name),
    onSuccess: () => {
      setNewDesig('');
      qc.invalidateQueries({ queryKey: ['designations'] });
    },
  });

  const delDesigMut = useMutation({
    mutationFn: (id: string) => settingsApi.deleteDesignation(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['designations'] }),
  });

  if (isLoading || !company) {
    return (
      <Stack gap="md">
        <Skeleton height={48} width={280} />
        <Skeleton height={400} />
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <PageHeader
        title="Settings"
        subtitle="Company profile, regional calendar, organizational lists, and module policies."
        breadcrumbs={[
          { label: 'Admin', path: '/hr/admin' },
          { label: 'Admin' },
          { label: 'Settings' },
        ]}
      />

      <Tabs defaultValue="company" variant="outline" radius="md">
        <Tabs.List mb="md" style={{ flexWrap: 'wrap' }}>
          <Tabs.Tab value="company">Company</Tabs.Tab>
          <Tabs.Tab value="policies">Policies</Tabs.Tab>
          <Tabs.Tab value="lists">Lists</Tabs.Tab>
          <Tabs.Tab value="leave">Leave</Tabs.Tab>
          <Tabs.Tab value="payroll">Payroll</Tabs.Tab>
          <Tabs.Tab value="expenses">Expenses</Tabs.Tab>
          <Tabs.Tab value="assets">Assets</Tabs.Tab>
          <Tabs.Tab value="letters">Letters</Tabs.Tab>
          <Tabs.Tab value="exit">Exit</Tabs.Tab>
          <Tabs.Tab value="hiring">Hiring</Tabs.Tab>
          <Tabs.Tab value="performance">Performance</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="company">
          <Card p="lg">
            <Stack gap="md">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label="Company name"
                  value={company.companyName}
                  onChange={(e) => setCompany({ ...company, companyName: e.currentTarget.value })}
                />
                <TextInput
                  label="Country"
                  value={company.country}
                  onChange={(e) => setCompany({ ...company, country: e.currentTarget.value })}
                />
                <TextInput
                  label="Currency"
                  value={company.currency}
                  onChange={(e) => setCompany({ ...company, currency: e.currentTarget.value })}
                />
                <TextInput
                  label="Time zone"
                  value={company.timezone}
                  onChange={(e) => setCompany({ ...company, timezone: e.currentTarget.value })}
                />
                <Select
                  label="Date format"
                  data={['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']}
                  value={company.dateFormat}
                  onChange={(v) => v && setCompany({ ...company, dateFormat: v })}
                />
                <Select
                  label="Financial year starts"
                  data={[
                    { value: '1', label: 'January' },
                    { value: '4', label: 'April' },
                    { value: '7', label: 'July' },
                    { value: '10', label: 'October' },
                  ]}
                  value={String(company.financialYearStartMonth)}
                  onChange={(v) =>
                    v && setCompany({ ...company, financialYearStartMonth: Number(v) })
                  }
                />
              </SimpleGrid>

              <div>
                <Text size="sm" fw={500} mb={6}>
                  Weekend days
                </Text>
                <Group gap="md">
                  {WEEKDAYS.map((day) => (
                    <Checkbox
                      key={day.value}
                      label={day.label}
                      checked={(company.weekendDays || []).includes(day.value)}
                      onChange={(e) => {
                        const checked = e.currentTarget.checked;
                        const next = checked
                          ? [...new Set([...company.weekendDays, day.value])]
                          : company.weekendDays.filter((d: number) => d !== day.value);
                        setCompany({ ...company, weekendDays: next });
                      }}
                    />
                  ))}
                </Group>
              </div>

              <Divider label="ID document types" labelPosition="left" />
              <Stack gap="xs">
                {(company.idDocumentTypes || []).map((doc: any, idx: number) => (
                  <Group key={doc.key || idx} align="center">
                    <TextInput
                      placeholder="Document name"
                      value={doc.name}
                      onChange={(e) => {
                        const next = [...company.idDocumentTypes];
                        next[idx] = { ...doc, name: e.currentTarget.value };
                        setCompany({ ...company, idDocumentTypes: next });
                      }}
                    />
                    <Checkbox
                      label="Back side"
                      checked={doc.requiresBackSide}
                      onChange={(e) => {
                        const next = [...company.idDocumentTypes];
                        next[idx] = { ...doc, requiresBackSide: e.currentTarget.checked };
                        setCompany({ ...company, idDocumentTypes: next });
                      }}
                    />
                    <ActionIcon
                      color="red"
                      variant="subtle"
                      onClick={() =>
                        setCompany({
                          ...company,
                          idDocumentTypes: company.idDocumentTypes.filter(
                            (_: any, i: number) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 size={16} />
                    </ActionIcon>
                  </Group>
                ))}
                <div>
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<Plus size={14} />}
                    onClick={() =>
                      setCompany({
                        ...company,
                        idDocumentTypes: [
                          ...company.idDocumentTypes,
                          {
                            key: `custom_${Date.now()}`,
                            name: 'New ID Document',
                            requiresBackSide: false,
                          },
                        ],
                      })
                    }
                  >
                    Add document type
                  </Button>
                </div>
              </Stack>

              <Group justify="flex-end">
                <Button
                  leftSection={<Save size={15} />}
                  loading={saveSection.isPending}
                  onClick={() => saveSection.mutate({ section: 'company', payload: company })}
                >
                  Save company settings
                </Button>
              </Group>
            </Stack>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="policies">
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Card p="lg">
              <Text fw={600}>Attendance policy</Text>
              <Text size="sm" c="dimmed" mt={4} mb="md">
                Shift start ({settings?.attendance?.shiftStart}), shift end (
                {settings?.attendance?.shiftEnd}), and grace period (
                {settings?.attendance?.graceMinutes} min).
              </Text>
              <Button variant="light" onClick={() => navigate('/hr/admin/attendance')}>
                Open attendance
              </Button>
            </Card>
            <Card p="lg">
              <Text fw={600}>Leave settings</Text>
              <Text size="sm" c="dimmed" mt={4} mb="md">
                Leave types, quotas, accrual rules, carry-forward, and leave year.
              </Text>
              <Button variant="light" onClick={() => navigate('/hr/admin/leave')}>
                Open leave management
              </Button>
            </Card>
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="lists">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Card p="lg">
              <Stack gap="sm">
                <Text fw={700}>Departments</Text>
                <Group gap="xs" wrap="wrap">
                  {departments.map((d) => (
                    <Badge
                      key={d._id}
                      variant={d.isStandard ? 'light' : 'filled'}
                      color={d.isStandard ? 'gray' : 'brand'}
                      rightSection={
                        !d.isStandard ? (
                          <ActionIcon
                            size="xs"
                            variant="transparent"
                            color="white"
                            onClick={() => delDeptMut.mutate(d._id)}
                          >
                            <Trash2 size={10} />
                          </ActionIcon>
                        ) : null
                      }
                    >
                      {d.name}
                    </Badge>
                  ))}
                </Group>
                <Group mt="xs">
                  <TextInput
                    placeholder="New department name"
                    value={newDept}
                    onChange={(e) => setNewDept(e.currentTarget.value)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    leftSection={<Plus size={14} />}
                    loading={addDeptMut.isPending}
                    onClick={() => newDept.trim() && addDeptMut.mutate(newDept.trim())}
                  >
                    Add department
                  </Button>
                </Group>
              </Stack>
            </Card>

            <Card p="lg">
              <Stack gap="sm">
                <Text fw={700}>Designations</Text>
                <Group gap="xs" wrap="wrap">
                  {designations.map((d) => (
                    <Badge
                      key={d._id}
                      variant={d.isStandard ? 'light' : 'filled'}
                      color={d.isStandard ? 'gray' : 'teal'}
                      rightSection={
                        !d.isStandard ? (
                          <ActionIcon
                            size="xs"
                            variant="transparent"
                            color="white"
                            onClick={() => delDesigMut.mutate(d._id)}
                          >
                            <Trash2 size={10} />
                          </ActionIcon>
                        ) : null
                      }
                    >
                      {d.name}
                    </Badge>
                  ))}
                </Group>
                <Group mt="xs">
                  <TextInput
                    placeholder="New designation name"
                    value={newDesig}
                    onChange={(e) => setNewDesig(e.currentTarget.value)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    leftSection={<Plus size={14} />}
                    loading={addDesigMut.isPending}
                    onClick={() => newDesig.trim() && addDesigMut.mutate(newDesig.trim())}
                  >
                    Add designation
                  </Button>
                </Group>
              </Stack>
            </Card>
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="leave">
          <Card p="lg">
            <Group justify="space-between">
              <div>
                <Text fw={600}>Leave Year: {settings?.leave?.leaveYearLabel}</Text>
                <Text size="sm" c="dimmed">
                  Manage leave types, quotas, and accrual rules directly inside the Leave module.
                </Text>
              </div>
              <Button onClick={() => navigate('/hr/admin/leave')}>Manage Leave Types</Button>
            </Group>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="payroll">
          <Card p="lg">
            <Group justify="space-between">
              <div>
                <Text fw={600}>
                  Country Pack: {settings?.payroll?.countryPack} (v{settings?.payroll?.packVersion})
                </Text>
                <Text size="sm" c="dimmed">
                  Pay day {settings?.payroll?.payDay} · Attendance cut-off{' '}
                  {settings?.payroll?.attendanceCutoffDay} · {settings?.payroll?.taxMethod}
                </Text>
              </div>
              <Button onClick={() => navigate('/hr/admin/payroll/settings')}>
                Open Payroll Settings
              </Button>
            </Group>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="expenses">
          {expenses && (
            <Card p="lg">
              <Stack gap="md">
                <Radio.Group
                  label="Payout mode"
                  value={expenses.payoutMode}
                  onChange={(v) => setExpenses({ ...expenses, payoutMode: v })}
                >
                  <Group mt="xs">
                    <Radio value="MANUAL" label="Manual payout" />
                    <Radio value="PAYROLL" label="Payroll integration" />
                  </Group>
                </Radio.Group>
                <Switch
                  label="Allow employee salary advances"
                  checked={expenses.allowAdvances}
                  onChange={(e) =>
                    setExpenses({ ...expenses, allowAdvances: e.currentTarget.checked })
                  }
                />
                <Table withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Category</Table.Th>
                      <Table.Th>Type</Table.Th>
                      <Table.Th>Monthly limit ({expenses.currency})</Table.Th>
                      <Table.Th>Receipt required above</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {(expenses.categories || []).map((c: any) => (
                      <Table.Tr key={c.id}>
                        <Table.Td fw={500}>{c.name}</Table.Td>
                        <Table.Td>{c.categoryType}</Table.Td>
                        <Table.Td>{c.monthlyLimit ?? 'No limit'}</Table.Td>
                        <Table.Td>{c.receiptRequiredAbove ?? 'Optional'}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
                <Group justify="flex-end">
                  <Button
                    leftSection={<Save size={15} />}
                    onClick={() => saveSection.mutate({ section: 'expenses', payload: expenses })}
                  >
                    Save expense settings
                  </Button>
                </Group>
              </Stack>
            </Card>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="assets">
          <Card p="lg">
            <Stack gap="sm">
              <Text fw={600}>Asset Types & Tag Prefixes</Text>
              {assets.map((t, idx) => (
                <Group key={t.id} align="center">
                  <TextInput
                    value={t.name}
                    onChange={(e) => {
                      const next = [...assets];
                      next[idx] = { ...t, name: e.currentTarget.value };
                      setAssets(next);
                    }}
                  />
                  <TextInput
                    w={90}
                    value={t.prefix}
                    onChange={(e) => {
                      const next = [...assets];
                      next[idx] = { ...t, prefix: e.currentTarget.value.toUpperCase() };
                      setAssets(next);
                    }}
                  />
                  <Switch
                    label="Active"
                    checked={t.isActive}
                    onChange={(e) => {
                      const next = [...assets];
                      next[idx] = { ...t, isActive: e.currentTarget.checked };
                      setAssets(next);
                    }}
                  />
                </Group>
              ))}
              <Group justify="flex-end" mt="sm">
                <Button
                  leftSection={<Save size={15} />}
                  onClick={() => saveSection.mutate({ section: 'assets', payload: assets })}
                >
                  Save asset types
                </Button>
              </Group>
            </Stack>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="letters">
          {letters && (
            <Card p="lg">
              <Stack gap="md">
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  <TextInput
                    label="Letterhead company name"
                    value={letters.companyName}
                    onChange={(e) => setLetters({ ...letters, companyName: e.currentTarget.value })}
                  />
                  <TextInput
                    label="Signatory name"
                    value={letters.signatoryName}
                    onChange={(e) =>
                      setLetters({ ...letters, signatoryName: e.currentTarget.value })
                    }
                  />
                  <TextInput
                    label="Signatory title"
                    value={letters.signatoryTitle}
                    onChange={(e) =>
                      setLetters({ ...letters, signatoryTitle: e.currentTarget.value })
                    }
                  />
                  <TextInput
                    label="Footer text"
                    value={letters.footerText}
                    onChange={(e) => setLetters({ ...letters, footerText: e.currentTarget.value })}
                  />
                </SimpleGrid>
                <Textarea
                  label="Company address"
                  value={letters.address}
                  onChange={(e) => setLetters({ ...letters, address: e.currentTarget.value })}
                />
                <Group justify="flex-end">
                  <Button
                    leftSection={<Save size={15} />}
                    onClick={() => saveSection.mutate({ section: 'letters', payload: letters })}
                  >
                    Save letter settings
                  </Button>
                </Group>
              </Stack>
            </Card>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="exit">
          {exitCfg && (
            <Card p="lg">
              <Stack gap="md">
                <SimpleGrid cols={{ base: 1, sm: 3 }}>
                  <NumberInput
                    label="Default notice period (days)"
                    value={exitCfg.defaultNoticePeriodDays}
                    onChange={(v) =>
                      setExitCfg({ ...exitCfg, defaultNoticePeriodDays: Number(v || 0) })
                    }
                  />
                  <NumberInput
                    label="Grace days after exit"
                    value={exitCfg.graceDaysAfterExit}
                    onChange={(v) =>
                      setExitCfg({ ...exitCfg, graceDaysAfterExit: Number(v || 0) })
                    }
                  />
                  <TextInput
                    label="Encashment pay base"
                    value={exitCfg.encashmentPayBase}
                    onChange={(e) =>
                      setExitCfg({ ...exitCfg, encashmentPayBase: e.currentTarget.value })
                    }
                  />
                </SimpleGrid>
                <Switch
                  label="Pay out leave balance (encashment)"
                  checked={exitCfg.payOutLeaveBalance}
                  onChange={(e) =>
                    setExitCfg({ ...exitCfg, payOutLeaveBalance: e.currentTarget.checked })
                  }
                />
                <Divider label="Exit reasons" labelPosition="left" />
                <Group gap="xs">
                  {(exitCfg.exitReasons || []).map((r: string) => (
                    <Badge
                      key={r}
                      variant="light"
                      rightSection={
                        <ActionIcon
                          size="xs"
                          variant="transparent"
                          onClick={() =>
                            setExitCfg({
                              ...exitCfg,
                              exitReasons: exitCfg.exitReasons.filter((x: string) => x !== r),
                            })
                          }
                        >
                          <Trash2 size={10} />
                        </ActionIcon>
                      }
                    >
                      {r}
                    </Badge>
                  ))}
                </Group>
                <Group>
                  <TextInput
                    placeholder="Add exit reason"
                    value={newExitReason}
                    onChange={(e) => setNewExitReason(e.currentTarget.value)}
                  />
                  <Button
                    variant="light"
                    onClick={() => {
                      if (newExitReason.trim()) {
                        setExitCfg({
                          ...exitCfg,
                          exitReasons: [...exitCfg.exitReasons, newExitReason.trim()],
                        });
                        setNewExitReason('');
                      }
                    }}
                  >
                    Add
                  </Button>
                </Group>
                <Group justify="flex-end">
                  <Button
                    leftSection={<Save size={15} />}
                    onClick={() => saveSection.mutate({ section: 'exit', payload: exitCfg })}
                  >
                    Save exit settings
                  </Button>
                </Group>
              </Stack>
            </Card>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="hiring">
          {hiring && (
            <Card p="lg">
              <Stack gap="md">
                <Text fw={600}>Default Hiring Pipeline Stages</Text>
                <Group gap="xs">
                  {(hiring.defaultStages || []).map((s: string) => (
                    <Badge key={s} variant="light" color="indigo">
                      {s}
                    </Badge>
                  ))}
                </Group>
                <Group>
                  <TextInput
                    placeholder="Add stage (inserted before Offer)"
                    value={newStage}
                    onChange={(e) => setNewStage(e.currentTarget.value)}
                  />
                  <Button
                    variant="light"
                    onClick={() => {
                      if (newStage.trim()) {
                        const list = [...hiring.defaultStages];
                        list.splice(Math.max(1, list.length - 2), 0, newStage.trim());
                        setHiring({ ...hiring, defaultStages: list });
                        setNewStage('');
                      }
                    }}
                  >
                    Add stage
                  </Button>
                </Group>
                <Divider label="Rejection reasons" labelPosition="left" />
                <Group gap="xs">
                  {(hiring.rejectionReasons || []).map((r: string) => (
                    <Badge key={r} variant="outline" color="red">
                      {r}
                    </Badge>
                  ))}
                </Group>
                <Group>
                  <TextInput
                    placeholder="Add rejection reason"
                    value={newRejectReason}
                    onChange={(e) => setNewRejectReason(e.currentTarget.value)}
                  />
                  <Button
                    variant="light"
                    onClick={() => {
                      if (newRejectReason.trim()) {
                        setHiring({
                          ...hiring,
                          rejectionReasons: [...hiring.rejectionReasons, newRejectReason.trim()],
                        });
                        setNewRejectReason('');
                      }
                    }}
                  >
                    Add reason
                  </Button>
                </Group>
                <Group justify="flex-end">
                  <Button
                    leftSection={<Save size={15} />}
                    onClick={() => saveSection.mutate({ section: 'hiring', payload: hiring })}
                  >
                    Save hiring settings
                  </Button>
                </Group>
              </Stack>
            </Card>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="performance">
          {perf && (
            <Card p="lg">
              <Stack gap="md">
                <Text fw={600}>Rating Scale (1–5) & Increment Matrix (%)</Text>
                <SimpleGrid cols={{ base: 1, sm: 5 }}>
                  {['1', '2', '3', '4', '5'].map((n) => (
                    <Card key={n} p="sm" withBorder>
                      <Text size="xs" fw={700} c="dimmed">
                        Rating {n}
                      </Text>
                      <TextInput
                        mt={4}
                        value={perf.ratingScaleLabels?.[n] || ''}
                        onChange={(e) =>
                          setPerf({
                            ...perf,
                            ratingScaleLabels: {
                              ...perf.ratingScaleLabels,
                              [n]: e.currentTarget.value,
                            },
                          })
                        }
                      />
                      <NumberInput
                        label="Increment %"
                        mt="xs"
                        value={perf.incrementMatrix?.[n] ?? 0}
                        onChange={(v) =>
                          setPerf({
                            ...perf,
                            incrementMatrix: {
                              ...perf.incrementMatrix,
                              [n]: Number(v || 0),
                            },
                          })
                        }
                      />
                    </Card>
                  ))}
                </SimpleGrid>
                <Group justify="flex-end">
                  <Button
                    leftSection={<Save size={15} />}
                    onClick={() => saveSection.mutate({ section: 'performance', payload: perf })}
                  >
                    Save performance settings
                  </Button>
                </Group>
              </Stack>
            </Card>
          )}
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
