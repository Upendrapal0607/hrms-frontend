import {
  ActionIcon,
  Alert,
  Button,
  Card,
  CopyButton,
  FileInput,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Stepper,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { employeesApi } from '@/api/employees.api';
import { filesApi } from '@/api/files.api';
import { settingsApi } from '@/api/settings.api';
import { PageHeader } from '@/components/PageHeader';

function generateRandomPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function OnboardingWizardPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [active, setActive] = useState(0);
  const [employeeCode, setEmployeeCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [workPhone, setWorkPhone] = useState('');

  const [department, setDepartment] = useState('Engineering');
  const [designation, setDesignation] = useState('');
  const [managerId, setManagerId] = useState<string | null>(null);
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10));
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const [password, setPassword] = useState(() => generateRandomPassword());
  const [loginRole, setLoginRole] = useState('EMPLOYEE');
  const [docCategory, setDocCategory] = useState('ID proof');
  const [initialDoc, setInitialDoc] = useState<{
    category: string;
    title: string;
    fileId: string;
    sizeBytes: number;
  } | null>(null);

  const [deptModalOpen, deptModal] = useDisclosure(false);
  const [desigModalOpen, desigModal] = useDisclosure(false);
  const [quickName, setQuickName] = useState('');
  const [stepError, setStepError] = useState<string | null>(null);

  const { data: nextCode } = useQuery({
    queryKey: ['employees-next-code'],
    queryFn: employeesApi.getNextCode,
  });

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: settingsApi.listDepartments,
  });

  const { data: designations = [] } = useQuery({
    queryKey: ['designations'],
    queryFn: settingsApi.listDesignations,
  });

  const { data: managersRes } = useQuery({
    queryKey: ['employees-managers-list'],
    queryFn: () => employeesApi.list({ page: 1, limit: 100 }),
  });

  useEffect(() => {
    if (!designation && designations.length > 0) {
      setDesignation(designations[0].name);
    }
  }, [designations, designation]);

  const addDeptMut = useMutation({
    mutationFn: (name: string) => settingsApi.addDepartment(name),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      setDepartment(created.name);
      setQuickName('');
      deptModal.close();
    },
  });

  const addDesigMut = useMutation({
    mutationFn: (name: string) => settingsApi.addDesignation(name),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['designations'] });
      setDesignation(created.name);
      setQuickName('');
      desigModal.close();
    },
  });

  const onboardMut = useMutation({
    mutationFn: () =>
      employeesApi.onboard({
        employeeCode: employeeCode.trim() || undefined,
        firstName,
        lastName,
        workEmail,
        workPhone: workPhone || undefined,
        department,
        designation,
        managerId,
        joiningDate,
        bank: { bankName, accountNumber, ifscCode },
        password,
        loginRole,
        initialDocument: initialDoc,
      }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      notifications.show({
        title: 'Employee onboarded',
        message: `${created.fullName} (${created.employeeCode}) is ready to sign in.`,
        color: 'teal',
      });
      navigate(`/hr/admin/employees?emp=${created.employeeCode}`);
    },
    onError: (err: any) => {
      setStepError(err?.response?.data?.message || 'Onboarding failed');
    },
  });

  const nextStep = () => {
    setStepError(null);
    if (active === 0) {
      if (!firstName.trim() || !lastName.trim() || !workEmail.trim()) {
        setStepError('First name, last name, and work email are required.');
        return;
      }
    }
    if (active === 1) {
      if (!department || !designation || !joiningDate) {
        setStepError('Department, designation, and joining date are required.');
        return;
      }
    }
    if (active === 2) {
      if (password.length < 8) {
        setStepError('Password must be at least 8 characters.');
        return;
      }
    }
    setActive((s) => Math.min(3, s + 1));
  };

  return (
    <Stack gap="md">
      <PageHeader
        title="Onboarding"
        subtitle="Add a new hire, set their login credentials, and attach initial files."
        breadcrumbs={[
          { label: 'Admin', path: '/hr/admin' },
          { label: 'People' },
          { label: 'Onboarding' },
        ]}
      />

      <Card p="xl">
        <Stepper active={active} onStepClick={setActive} mb="xl">
          <Stepper.Step label="Basics" description="Identity & contact" />
          <Stepper.Step label="Job" description="Role & bank" />
          <Stepper.Step label="Login" description="Access & docs" />
          <Stepper.Step label="Review" description="Confirm & create" />
        </Stepper>

        {stepError && (
          <Alert color="red" mb="md">
            {stepError}
          </Alert>
        )}

        {active === 0 && (
          <Stack gap="md">
            <TextInput
              label="Employee ID"
              description="Leave blank to use the next ID. It cannot be changed later."
              placeholder={`Auto (${nextCode || 'EMP001'})`}
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.currentTarget.value)}
            />
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <TextInput
                label="First name"
                required
                placeholder="Alice"
                value={firstName}
                onChange={(e) => setFirstName(e.currentTarget.value)}
              />
              <TextInput
                label="Last name"
                required
                placeholder="Cooper"
                value={lastName}
                onChange={(e) => setLastName(e.currentTarget.value)}
              />
            </SimpleGrid>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <TextInput
                label="Work email"
                required
                placeholder="alice.cooper@company.com"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.currentTarget.value)}
              />
              <TextInput
                label="Phone"
                description="Optional. Include country code to share credentials on WhatsApp."
                placeholder="+1 555 000 0000"
                value={workPhone}
                onChange={(e) => setWorkPhone(e.currentTarget.value)}
              />
            </SimpleGrid>
          </Stack>
        )}

        {active === 1 && (
          <Stack gap="md">
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <Group align="flex-end" gap="xs">
                <Select
                  label="Department"
                  required
                  data={departments.map((d) => d.name)}
                  value={department}
                  onChange={(v) => v && setDepartment(v)}
                  style={{ flex: 1 }}
                />
                <Button
                  variant="light"
                  size="sm"
                  leftSection={<Plus size={14} />}
                  onClick={deptModal.open}
                >
                  New
                </Button>
              </Group>

              <Group align="flex-end" gap="xs">
                <Select
                  label="Designation"
                  required
                  data={designations.map((d) => d.name)}
                  value={designation}
                  onChange={(v) => v && setDesignation(v)}
                  style={{ flex: 1 }}
                />
                <Button
                  variant="light"
                  size="sm"
                  leftSection={<Plus size={14} />}
                  onClick={desigModal.open}
                >
                  New
                </Button>
              </Group>

              <Select
                label="Reporting manager"
                placeholder="None / N/A (self managed)"
                clearable
                data={(managersRes?.data || []).map((m) => ({
                  value: m._id,
                  label: `${m.fullName} — ${m.designation} (${m.employeeCode})`,
                }))}
                value={managerId}
                onChange={setManagerId}
              />

              <TextInput
                label="Joining date"
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.currentTarget.value)}
              />
            </SimpleGrid>

            <Text fw={600} size="sm" mt="sm">
              Bank details (optional)
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <TextInput
                label="Bank name"
                value={bankName}
                onChange={(e) => setBankName(e.currentTarget.value)}
              />
              <TextInput
                label="Account number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.currentTarget.value)}
              />
              <TextInput
                label="IFSC code"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.currentTarget.value)}
              />
            </SimpleGrid>
          </Stack>
        )}

        {active === 2 && (
          <Stack gap="md">
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <Group align="flex-end" gap="xs">
                <TextInput
                  label="Initial Password"
                  description="Stored hashed; copy now if sharing directly with the employee."
                  value={password}
                  onChange={(e) => setPassword(e.currentTarget.value)}
                  style={{ flex: 1 }}
                  rightSection={
                    <CopyButton value={password}>
                      {({ copied, copy }) => (
                        <Tooltip label={copied ? 'Copied' : 'Copy'}>
                          <ActionIcon variant="subtle" onClick={copy}>
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                          </ActionIcon>
                        </Tooltip>
                      )}
                    </CopyButton>
                  }
                />
                <Button
                  variant="light"
                  leftSection={<RefreshCw size={14} />}
                  onClick={() => setPassword(generateRandomPassword())}
                >
                  Generate
                </Button>
              </Group>

              <Select
                label="Login role"
                data={['EMPLOYEE', 'HR', 'FINANCE', 'OWNER']}
                value={loginRole}
                onChange={(v) => v && setLoginRole(v)}
              />
            </SimpleGrid>

            <Text fw={600} size="sm" mt="sm">
              Initial document (optional)
            </Text>
            <Group align="flex-end">
              <Select
                label="Document category"
                data={['ID proof', 'Offer Letter', 'Appointment Letter', 'Other']}
                value={docCategory}
                onChange={(v) => v && setDocCategory(v)}
              />
              <FileInput
                label="Attach file"
                placeholder="PDF, PNG, JPG up to 5 MB"
                onChange={async (file) => {
                  if (!file) return;
                  const uploaded = await filesApi.upload(file);
                  setInitialDoc({
                    category: docCategory,
                    title: uploaded.originalName,
                    fileId: uploaded.id,
                    sizeBytes: uploaded.sizeBytes,
                  });
                }}
              />
            </Group>
          </Stack>
        )}

        {active === 3 && (
          <Card withBorder p="md">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
              <Text size="sm">
                <b>Employee ID:</b> {employeeCode || `Auto (${nextCode || 'next'})`}
              </Text>
              <Text size="sm">
                <b>Name:</b> {firstName} {lastName}
              </Text>
              <Text size="sm">
                <b>Work Email:</b> {workEmail}
              </Text>
              <Text size="sm">
                <b>Department:</b> {department}
              </Text>
              <Text size="sm">
                <b>Designation:</b> {designation}
              </Text>
              <Text size="sm">
                <b>Joining Date:</b> {joiningDate}
              </Text>
              <Text size="sm">
                <b>Login Role:</b> {loginRole}
              </Text>
              <Text size="sm">
                <b>Initial Document:</b> {initialDoc ? initialDoc.title : 'None'}
              </Text>
            </SimpleGrid>
          </Card>
        )}

        <Group justify="space-between" mt="xl">
          <Button
            variant="default"
            onClick={() => (active === 0 ? navigate('/hr/admin/employees') : setActive(active - 1))}
          >
            {active === 0 ? 'Cancel' : 'Back'}
          </Button>
          {active < 3 ? (
            <Button onClick={nextStep}>Next</Button>
          ) : (
            <Button loading={onboardMut.isPending} onClick={() => onboardMut.mutate()}>
              Create employee
            </Button>
          )}
        </Group>
      </Card>

      <Modal opened={deptModalOpen} onClose={deptModal.close} title="New department">
        <Stack gap="sm">
          <TextInput
            label="Department name"
            value={quickName}
            onChange={(e) => setQuickName(e.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button onClick={() => quickName.trim() && addDeptMut.mutate(quickName)}>Add</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={desigModalOpen} onClose={desigModal.close} title="New designation">
        <Stack gap="sm">
          <TextInput
            label="Designation name"
            value={quickName}
            onChange={(e) => setQuickName(e.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button onClick={() => quickName.trim() && addDesigMut.mutate(quickName)}>Add</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
