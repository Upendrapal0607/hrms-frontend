import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CopyButton,
  Divider,
  Drawer,
  FileInput,
  Group,
  Modal,
  Pagination,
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
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpDown,
  Check,
  Copy,
  Download,
  KeyRound,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmployeeDto, employeesApi } from '@/api/employees.api';
import { filesApi } from '@/api/files.api';
import { settingsApi } from '@/api/settings.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { LoginRole } from '@/types/auth';

export function EmployeesPage() {
  const { user } = useAuth();
  const canEdit = user?.loginRole !== 'FINANCE';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState('employeeCode');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(
    searchParams.get('emp'),
  );
  const [importOpen, importModal] = useDisclosure(false);
  const [importFile, setImportFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['employees', page, search, department, status, sortBy, sortDir],
    queryFn: () =>
      employeesApi.list({ page, limit: 20, search, department, status, sortBy, sortDir }),
  });

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: settingsApi.listDepartments,
  });

  const { data: designations = [] } = useQuery({
    queryKey: ['designations'],
    queryFn: settingsApi.listDesignations,
  });

  const { data: allManagersRes } = useQuery({
    queryKey: ['employees-managers-list'],
    queryFn: () => employeesApi.list({ page: 1, limit: 100 }),
  });

  const employees = data?.data || [];
  const total = data?.meta?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const openDrawer = (empCode: string) => {
    setSelectedEmpId(empCode);
    setSearchParams({ emp: empCode });
  };

  const closeDrawer = () => {
    setSelectedEmpId(null);
    setSearchParams({});
  };

  const handleExport = async () => {
    const blob = await employeesApi.exportXlsx({ search, department, status });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workdoo-employees.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importMut = useMutation({
    mutationFn: (file: File) => employeesApi.importXlsx(file),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      importModal.close();
      setImportFile(null);
      notifications.show({
        title: 'Import completed',
        message: `Created ${res.created} employee(s). ${res.errors.length} row error(s).`,
        color: res.errors.length > 0 ? 'yellow' : 'teal',
      });
    },
    onError: (err: any) => {
      notifications.show({
        title: 'Import failed',
        message: err?.response?.data?.message || 'Unable to import file',
        color: 'red',
      });
    },
  });

  return (
    <Stack gap="md">
      <PageHeader
        title="Employees"
        subtitle={`${total} people in your organization`}
        breadcrumbs={[
          { label: 'Admin', path: '/hr/admin' },
          { label: 'People' },
          { label: 'Employees' },
        ]}
        actions={
          <>
            <Button
              variant="default"
              leftSection={<Download size={15} />}
              onClick={handleExport}
            >
              Export
            </Button>
            {canEdit && (
              <>
                <Button
                  variant="default"
                  leftSection={<Upload size={15} />}
                  onClick={importModal.open}
                >
                  Import
                </Button>
                <Button
                  leftSection={<UserPlus size={15} />}
                  onClick={() => navigate('/hr/admin/onboard')}
                >
                  Add employee
                </Button>
              </>
            )}
          </>
        }
      />

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <StatsCard
          label="Total Directory"
          value={total}
          subtitle="Employees matching filter"
          icon={<Users size={20} />}
          color="brand"
        />
        <StatsCard
          label="Active Staff"
          value={employees.filter((e) => e.status === 'ACTIVE').length}
          subtitle="On current page"
          icon={<Users size={20} />}
          color="teal"
        />
        <StatsCard
          label="Departments"
          value={departments.length}
          subtitle="Configured teams"
          icon={<Users size={20} />}
          color="indigo"
        />
      </SimpleGrid>

      <Card p="md">
        <Group gap="sm" mb="md" wrap="wrap">
          <TextInput
            placeholder="Search by name, ID, email, designation, or department"
            leftSection={<Search size={15} />}
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value);
              setPage(1);
            }}
            style={{ flex: 1, minWidth: 260 }}
          />
          <Select
            placeholder="All departments"
            value={department}
            onChange={(v) => {
              setDepartment(v || 'all');
              setPage(1);
            }}
            data={[
              { value: 'all', label: 'All departments' },
              ...departments.map((d) => ({ value: d.name, label: d.name })),
            ]}
            w={180}
          />
          <Select
            placeholder="All statuses"
            value={status}
            onChange={(v) => {
              setStatus(v || 'all');
              setPage(1);
            }}
            data={[
              { value: 'all', label: 'All statuses' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
            ]}
            w={150}
          />
        </Group>

        {isLoading ? (
          <Stack gap="xs">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Stack>
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<Users size={24} />}
            title="No employees found"
            description="No directory records matched your filters. Onboard your first employee or adjust search."
            action={
              canEdit ? (
                <Button onClick={() => navigate('/hr/admin/onboard')}>Onboard employee</Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <Table.ScrollContainer minWidth={820}>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th
                      onClick={() => toggleSort('fullName')}
                      style={{ cursor: 'pointer' }}
                    >
                      <Group gap={4}>
                        <span>Employee</span>
                        <ArrowUpDown size={13} />
                      </Group>
                    </Table.Th>
                    <Table.Th
                      onClick={() => toggleSort('employeeCode')}
                      style={{ cursor: 'pointer' }}
                    >
                      <Group gap={4}>
                        <span>ID</span>
                        <ArrowUpDown size={13} />
                      </Group>
                    </Table.Th>
                    <Table.Th
                      onClick={() => toggleSort('department')}
                      style={{ cursor: 'pointer' }}
                    >
                      <Group gap={4}>
                        <span>Department</span>
                        <ArrowUpDown size={13} />
                      </Group>
                    </Table.Th>
                    <Table.Th
                      onClick={() => toggleSort('designation')}
                      style={{ cursor: 'pointer' }}
                    >
                      Designation
                    </Table.Th>
                    <Table.Th>Manager</Table.Th>
                    <Table.Th onClick={() => toggleSort('status')} style={{ cursor: 'pointer' }}>
                      Status
                    </Table.Th>
                    <Table.Th>Login role</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {employees.map((emp) => {
                    const initials = emp.fullName
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <Table.Tr
                        key={emp._id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => openDrawer(emp.employeeCode)}
                      >
                        <Table.Td>
                          <Group gap="sm" wrap="nowrap">
                            <Avatar radius="xl" color="brand" size={34}>
                              {initials}
                            </Avatar>
                            <div>
                              <Text size="sm" fw={600}>
                                {emp.fullName}
                              </Text>
                              <Text size="xs" c="dimmed">
                                {emp.workEmail}
                              </Text>
                            </div>
                          </Group>
                        </Table.Td>
                        <Table.Td>
                          <Badge variant="outline" color="gray" size="sm">
                            {emp.employeeCode}
                          </Badge>
                        </Table.Td>
                        <Table.Td>{emp.department}</Table.Td>
                        <Table.Td>{emp.designation}</Table.Td>
                        <Table.Td>
                          <Text size="sm" c={emp.managerName ? undefined : 'dimmed'}>
                            {emp.managerName || '—'}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <StatusBadge status={emp.status} />
                        </Table.Td>
                        <Table.Td>
                          <Badge variant="light" color="indigo" size="sm">
                            {emp.loginRole}
                          </Badge>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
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

      <Modal opened={importOpen} onClose={importModal.close} title="Bulk Import Employees">
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            Upload an Excel (.xlsx) or CSV file (up to 500 rows) with columns:{' '}
            <b>First Name</b>, <b>Last Name</b>, <b>Work Email</b>, <b>Department</b>,{' '}
            <b>Designation</b>, <b>Joining Date</b>, and optional <b>Employee ID</b>. Salary is not
            imported here.
          </Text>
          <FileInput
            label="Spreadsheet file"
            accept=".xlsx,.xls,.csv"
            value={importFile}
            onChange={setImportFile}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={importModal.close}>
              Cancel
            </Button>
            <Button
              disabled={!importFile}
              loading={importMut.isPending}
              onClick={() => importFile && importMut.mutate(importFile)}
            >
              Import rows
            </Button>
          </Group>
        </Stack>
      </Modal>

      {selectedEmpId && (
        <EmployeeDetailDrawer
          empIdOrCode={selectedEmpId}
          canEdit={canEdit}
          departments={departments.map((d) => d.name)}
          designations={designations.map((d) => d.name)}
          managers={(allManagersRes?.data || []).map((m) => ({
            value: m._id,
            label: `${m.fullName} — ${m.designation} (${m.employeeCode})`,
          }))}
          onClose={closeDrawer}
        />
      )}
    </Stack>
  );
}

interface DrawerProps {
  empIdOrCode: string;
  canEdit: boolean;
  departments: string[];
  designations: string[];
  managers: Array<{ value: string; label: string }>;
  onClose: () => void;
}

function EmployeeDetailDrawer({
  empIdOrCode,
  canEdit,
  departments,
  designations,
  managers,
  onClose,
}: DrawerProps) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: emp, isLoading } = useQuery({
    queryKey: ['employee-detail', empIdOrCode],
    queryFn: () => employeesApi.getOne(empIdOrCode),
  });

  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<EmployeeDto | null>(null);
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [docCategory, setDocCategory] = useState('ID proof');

  useEffect(() => {
    if (emp) {
      setDraft(JSON.parse(JSON.stringify(emp)));
    }
  }, [emp]);

  const updateMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      employeesApi.update(empIdOrCode, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee-detail', empIdOrCode] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      setEditMode(false);
      notifications.show({
        title: 'Employee updated',
        message: 'Changes saved to MongoDB.',
        color: 'teal',
      });
    },
    onError: (err: any) => {
      notifications.show({
        title: 'Update failed',
        message: err?.response?.data?.message || 'Unable to save',
        color: 'red',
      });
    },
  });

  const resetPwdMut = useMutation({
    mutationFn: () => employeesApi.resetPassword(empIdOrCode),
    onSuccess: (res) => {
      setResetResult(res.temporaryPassword);
      notifications.show({
        title: 'Password reset',
        message: 'Temporary password generated (shown once below).',
        color: 'indigo',
      });
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => employeesApi.remove(empIdOrCode),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      notifications.show({ title: 'Deleted', message: 'Employee removed.', color: 'gray' });
      onClose();
    },
  });

  const handleUploadAndAttach = async (
    file: File | null,
    onDone: (fileId: string, originalName: string, sizeBytes: number) => void,
  ) => {
    if (!file) return;
    try {
      const uploaded = await filesApi.upload(file);
      onDone(uploaded.id, uploaded.originalName, uploaded.sizeBytes);
      notifications.show({
        title: 'File uploaded',
        message: uploaded.originalName,
        color: 'teal',
      });
    } catch (err: any) {
      notifications.show({
        title: 'Upload failed',
        message: err?.response?.data?.message || 'Upload error',
        color: 'red',
      });
    }
  };

  const handleDownload = async (fileId: string, filename: string) => {
    const blob = await filesApi.downloadBlob(fileId);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      size="xl"
      title={
        emp ? (
          <Group gap="sm">
            <Text fw={700} size="lg">
              {emp.fullName}
            </Text>
            <Badge variant="outline">{emp.employeeCode}</Badge>
            <StatusBadge status={emp.status} />
          </Group>
        ) : (
          'Loading employee...'
        )
      }
    >
      {isLoading || !draft || !emp ? (
        <Stack gap="sm">
          <Skeleton height={40} />
          <Skeleton height={300} />
        </Stack>
      ) : (
        <Stack gap="md">
          {canEdit && (
            <Group justify="flex-end">
              {editMode ? (
                <>
                  <Button
                    variant="default"
                    size="xs"
                    onClick={() => {
                      setDraft(JSON.parse(JSON.stringify(emp)));
                      setEditMode(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="xs"
                    loading={updateMut.isPending}
                    onClick={() => updateMut.mutate(draft as unknown as Record<string, unknown>)}
                  >
                    Save changes
                  </Button>
                </>
              ) : (
                <Button size="xs" variant="light" onClick={() => setEditMode(true)}>
                  Edit profile
                </Button>
              )}
            </Group>
          )}

          <Tabs defaultValue="overview" variant="pills" radius="md">
            <Tabs.List mb="md" style={{ flexWrap: 'wrap' }}>
              <Tabs.Tab value="overview">Overview</Tabs.Tab>
              <Tabs.Tab value="personal">Personal</Tabs.Tab>
              <Tabs.Tab value="identity">Identity</Tabs.Tab>
              <Tabs.Tab value="bank">Bank</Tabs.Tab>
              <Tabs.Tab value="salary">Salary</Tabs.Tab>
              <Tabs.Tab value="documents">Documents</Tabs.Tab>
              <Tabs.Tab value="assets">Assets</Tabs.Tab>
              {canEdit && <Tabs.Tab value="access">Access</Tabs.Tab>}
            </Tabs.List>

            <Tabs.Panel value="overview">
              <Stack gap="sm">
                <SimpleGrid cols={2}>
                  <TextInput label="Employee ID" value={draft.employeeCode} disabled />
                  <TextInput
                    label="Joining date"
                    value={draft.joiningDate}
                    disabled={!editMode}
                    onChange={(e) => setDraft({ ...draft, joiningDate: e.currentTarget.value })}
                  />
                  <TextInput
                    label="First name"
                    value={draft.firstName}
                    disabled={!editMode}
                    onChange={(e) => setDraft({ ...draft, firstName: e.currentTarget.value })}
                  />
                  <TextInput
                    label="Last name"
                    value={draft.lastName}
                    disabled={!editMode}
                    onChange={(e) => setDraft({ ...draft, lastName: e.currentTarget.value })}
                  />
                  <TextInput
                    label="Work email"
                    value={draft.workEmail}
                    disabled={!editMode}
                    onChange={(e) => setDraft({ ...draft, workEmail: e.currentTarget.value })}
                  />
                  <TextInput
                    label="Work phone"
                    value={draft.workPhone || ''}
                    disabled={!editMode}
                    onChange={(e) => setDraft({ ...draft, workPhone: e.currentTarget.value })}
                  />
                  <Select
                    label="Department"
                    data={departments}
                    value={draft.department}
                    disabled={!editMode}
                    onChange={(v) => v && setDraft({ ...draft, department: v })}
                  />
                  <Select
                    label="Designation"
                    data={designations}
                    value={draft.designation}
                    disabled={!editMode}
                    onChange={(v) => v && setDraft({ ...draft, designation: v })}
                  />
                  <Select
                    label="Reporting manager"
                    clearable
                    data={managers.filter((m) => m.value !== emp._id)}
                    value={draft.managerId || null}
                    disabled={!editMode}
                    onChange={(v) => setDraft({ ...draft, managerId: v || null })}
                  />
                </SimpleGrid>

                {canEdit && (
                  <>
                    <Divider label="Password Security (Hashed — Never Plaintext)" labelPosition="left" mt="sm" />
                    <Group>
                      <Button
                        size="xs"
                        variant="outline"
                        leftSection={<KeyRound size={14} />}
                        loading={resetPwdMut.isPending}
                        onClick={() => resetPwdMut.mutate()}
                      >
                        Reset & Generate Temporary Password
                      </Button>
                    </Group>
                    {resetResult && (
                      <Alert color="indigo" title="One-time temporary password">
                        <Group justify="space-between">
                          <Text fw={700} ff="monospace">
                            {resetResult}
                          </Text>
                          <CopyButton value={resetResult}>
                            {({ copied, copy }) => (
                              <Tooltip label={copied ? 'Copied' : 'Copy'}>
                                <ActionIcon variant="subtle" onClick={copy}>
                                  {copied ? <Check size={14} /> : <Copy size={14} />}
                                </ActionIcon>
                              </Tooltip>
                            )}
                          </CopyButton>
                        </Group>
                      </Alert>
                    )}
                  </>
                )}
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="personal">
              <Stack gap="sm">
                <SimpleGrid cols={2}>
                  <TextInput
                    label="Mobile phone"
                    value={draft.personal?.mobilePhone || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personal: { ...draft.personal, mobilePhone: e.currentTarget.value },
                      })
                    }
                  />
                  <TextInput
                    label="Secondary email"
                    value={draft.personal?.secondaryEmail || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personal: { ...draft.personal, secondaryEmail: e.currentTarget.value },
                      })
                    }
                  />
                  <TextInput
                    label="Gender"
                    value={draft.personal?.gender || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personal: { ...draft.personal, gender: e.currentTarget.value },
                      })
                    }
                  />
                  <TextInput
                    label="Birth date"
                    value={draft.personal?.birthDate || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personal: { ...draft.personal, birthDate: e.currentTarget.value },
                      })
                    }
                  />
                  <TextInput
                    label="Nationality"
                    value={draft.personal?.nationality || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personal: { ...draft.personal, nationality: e.currentTarget.value },
                      })
                    }
                  />
                  <TextInput
                    label="Emergency contact name"
                    value={draft.personal?.emergencyContactName || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personal: {
                          ...draft.personal,
                          emergencyContactName: e.currentTarget.value,
                        },
                      })
                    }
                  />
                </SimpleGrid>
                <Textarea
                  label="Current address"
                  value={draft.personal?.currentAddress || ''}
                  disabled={!editMode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      personal: { ...draft.personal, currentAddress: e.currentTarget.value },
                    })
                  }
                />
                <Textarea
                  label="About me"
                  value={draft.personal?.aboutMe || ''}
                  disabled={!editMode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      personal: { ...draft.personal, aboutMe: e.currentTarget.value },
                    })
                  }
                />
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="identity">
              <Stack gap="sm">
                <Text size="sm" c="dimmed">
                  Upload and inspect identity documents (Aadhaar, PAN, Passport).
                </Text>
                {(draft.identityDocs || []).map((doc, idx) => (
                  <Card key={idx} p="sm" withBorder>
                    <Group justify="space-between">
                      <div>
                        <Text fw={600} size="sm">
                          {doc.docTypeKey}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {doc.docNumber || 'No number'}
                        </Text>
                      </div>
                      <Group gap="xs">
                        {doc.frontFileId && (
                          <Button
                            size="xs"
                            variant="light"
                            onClick={() => handleDownload(doc.frontFileId!, `${doc.docTypeKey}-front`)}
                          >
                            View front
                          </Button>
                        )}
                      </Group>
                    </Group>
                  </Card>
                ))}
                {editMode && (
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<Plus size={14} />}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        identityDocs: [
                          ...draft.identityDocs,
                          { docTypeKey: 'PAN Card', docNumber: '', frontFileId: null, backFileId: null },
                        ],
                      })
                    }
                  >
                    Add identity document
                  </Button>
                )}
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="bank">
              <Stack gap="sm">
                <SimpleGrid cols={2}>
                  <TextInput
                    label="Bank name"
                    value={draft.bank?.bankName || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({ ...draft, bank: { ...draft.bank, bankName: e.currentTarget.value } })
                    }
                  />
                  <TextInput
                    label="Account number"
                    value={draft.bank?.accountNumber || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bank: { ...draft.bank, accountNumber: e.currentTarget.value },
                      })
                    }
                  />
                  <TextInput
                    label="IFSC / Routing code"
                    value={draft.bank?.ifscCode || ''}
                    disabled={!editMode}
                    onChange={(e) =>
                      setDraft({ ...draft, bank: { ...draft.bank, ifscCode: e.currentTarget.value } })
                    }
                  />
                </SimpleGrid>
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="salary">
              <Alert color="blue" variant="light" title="Payroll Profile">
                Salary structures, tax regimes, revisions, and YTD opening balances are managed in
                the Payroll module (M8).
                <Button
                  size="xs"
                  variant="light"
                  mt="sm"
                  onClick={() => navigate('/hr/admin/payroll')}
                >
                  Go to Payroll
                </Button>
              </Alert>
            </Tabs.Panel>

            <Tabs.Panel value="documents">
              <Stack gap="sm">
                {canEdit && (
                  <Group align="flex-end">
                    <Select
                      label="Category"
                      data={['ID proof', 'Offer Letter', 'Appointment Letter', 'Other']}
                      value={docCategory}
                      onChange={(v) => v && setDocCategory(v)}
                    />
                    <FileInput
                      label="Upload employee document"
                      placeholder="Select PDF or image"
                      onChange={(f) =>
                        handleUploadAndAttach(f, (fileId, title, sizeBytes) => {
                          const nextDocs = [
                            ...draft.documents,
                            {
                              category: docCategory,
                              title,
                              fileId,
                              sizeBytes,
                              uploadedAt: new Date().toISOString().slice(0, 10),
                            },
                          ];
                          updateMut.mutate({ documents: nextDocs });
                        })
                      }
                    />
                  </Group>
                )}

                {draft.documents.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    No employee documents uploaded yet.
                  </Text>
                ) : (
                  draft.documents.map((doc, idx) => (
                    <Card key={idx} p="sm" withBorder>
                      <Group justify="space-between">
                        <div>
                          <Text fw={600} size="sm">
                            {doc.title}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {doc.category} · {Math.round((doc.sizeBytes || 0) / 1024)} KB ·{' '}
                            {doc.uploadedAt}
                          </Text>
                        </div>
                        <Button
                          size="xs"
                          variant="light"
                          leftSection={<Download size={13} />}
                          onClick={() => handleDownload(doc.fileId, doc.title)}
                        >
                          Download
                        </Button>
                      </Group>
                    </Card>
                  ))
                )}
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="assets">
              <Text size="sm" c="dimmed">
                Assigned assets for {emp.fullName} will appear here once linked in Assets (M6).
              </Text>
            </Tabs.Panel>

            {canEdit && (
              <Tabs.Panel value="access">
                <Stack gap="md">
                  <Text size="xs" c="dimmed">
                    Changes on this tab apply straight away.
                  </Text>
                  <Select
                    label="Login role"
                    description="What this person can do in WorkDoo"
                    data={['EMPLOYEE', 'HR', 'FINANCE', 'OWNER']}
                    value={emp.loginRole}
                    onChange={(v) => v && updateMut.mutate({ loginRole: v as LoginRole })}
                  />
                  <Switch
                    label="Active"
                    description="Inactive employees cannot sign in"
                    checked={emp.status === 'ACTIVE'}
                    onChange={(e) =>
                      updateMut.mutate({ status: e.currentTarget.checked ? 'ACTIVE' : 'INACTIVE' })
                    }
                  />
                  <Switch
                    label="Employee can edit their profile"
                    description="Lets the employee change personal/bank details in their portal"
                    checked={emp.canEditProfile}
                    onChange={(e) =>
                      updateMut.mutate({ canEditProfile: e.currentTarget.checked })
                    }
                  />
                  <Switch
                    label="First-time profile setup done"
                    checked={emp.profileSetupDone}
                    onChange={(e) =>
                      updateMut.mutate({ profileSetupDone: e.currentTarget.checked })
                    }
                  />
                  <Divider />
                  <Alert color="red" variant="light" title="Danger Zone">
                    <Group justify="space-between" align="center">
                      <Text size="xs">
                        Permanently deletes this employee profile and login account.
                      </Text>
                      <Button
                        size="xs"
                        color="red"
                        leftSection={<Trash2 size={14} />}
                        loading={deleteMut.isPending}
                        onClick={() => deleteMut.mutate()}
                      >
                        Delete employee
                      </Button>
                    </Group>
                  </Alert>
                </Stack>
              </Tabs.Panel>
            )}
          </Tabs>
        </Stack>
      )}
    </Drawer>
  );
}
