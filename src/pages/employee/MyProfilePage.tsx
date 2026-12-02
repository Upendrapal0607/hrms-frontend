import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Skeleton,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Edit3 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { employeesApi } from '@/api/employees.api';
import { filesApi } from '@/api/files.api';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export function MyProfilePage() {
  const qc = useQueryClient();
  const [editOpen, editModal] = useDisclosure(false);

  const { data: emp, isLoading, error } = useQuery({
    queryKey: ['my-profile'],
    queryFn: employeesApi.getMyProfile,
  });

  const [workPhone, setWorkPhone] = useState('');
  const [personal, setPersonal] = useState<Record<string, string>>({});
  const [bank, setBank] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (emp) {
      setWorkPhone(emp.workPhone || '');
      setPersonal(emp.personal || {});
      setBank(emp.bank || {});
    }
  }, [emp]);

  const updateMut = useMutation({
    mutationFn: () => employeesApi.updateMyProfile({ workPhone, personal, bank }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-profile'] });
      editModal.close();
      notifications.show({
        title: 'Profile updated',
        message: 'Your personal details have been saved.',
        color: 'teal',
      });
    },
    onError: (err: any) => {
      notifications.show({
        title: 'Update failed',
        message: err?.response?.data?.message || 'Unable to update profile',
        color: 'red',
      });
    },
  });

  const handleDownload = async (fileId: string, name: string) => {
    const blob = await filesApi.downloadBlob(fileId);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <Stack gap="md">
        <Skeleton height={48} width={260} />
        <Skeleton height={300} />
      </Stack>
    );
  }

  if (error || !emp) {
    return <Alert color="red">Could not load your employee profile.</Alert>;
  }

  const initials = emp.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Stack gap="md">
      <PageHeader
        title="Profile"
        subtitle="Your employment record, personal details, bank information, and documents."
        breadcrumbs={[{ label: 'Employee', path: '/hr/employee' }, { label: 'Profile' }]}
        actions={
          emp.canEditProfile ? (
            <Button leftSection={<Edit3 size={15} />} onClick={editModal.open}>
              Edit profile
            </Button>
          ) : undefined
        }
      />

      <Card p="lg">
        <Group justify="space-between" mb="lg">
          <Group gap="md">
            <Avatar size={64} radius="xl" color="brand">
              {initials}
            </Avatar>
            <div>
              <Group gap="xs">
                <Text fw={700} size="xl">
                  {emp.fullName}
                </Text>
                <Badge variant="outline">{emp.employeeCode}</Badge>
                <StatusBadge status={emp.status} />
              </Group>
              <Text size="sm" c="dimmed">
                {emp.designation} · {emp.department}
              </Text>
            </div>
          </Group>
        </Group>

        <Tabs defaultValue="overview" variant="pills" radius="md">
          <Tabs.List mb="md">
            <Tabs.Tab value="overview">Overview</Tabs.Tab>
            <Tabs.Tab value="personal">Personal</Tabs.Tab>
            <Tabs.Tab value="identity">Identity</Tabs.Tab>
            <Tabs.Tab value="bank">Bank and files</Tabs.Tab>
            <Tabs.Tab value="documents">My documents</Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="overview">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <Text size="sm">
                <b>Work email:</b> {emp.workEmail}
              </Text>
              <Text size="sm">
                <b>Work phone:</b> {emp.workPhone || '—'}
              </Text>
              <Text size="sm">
                <b>Department:</b> {emp.department}
              </Text>
              <Text size="sm">
                <b>Designation:</b> {emp.designation}
              </Text>
              <Text size="sm">
                <b>Joining date:</b> {emp.joiningDate}
              </Text>
            </SimpleGrid>
          </Tabs.Panel>

          <Tabs.Panel value="personal">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <Text size="sm">
                <b>Mobile:</b> {emp.personal?.mobilePhone || '—'}
              </Text>
              <Text size="sm">
                <b>Secondary email:</b> {emp.personal?.secondaryEmail || '—'}
              </Text>
              <Text size="sm">
                <b>Nationality:</b> {emp.personal?.nationality || '—'}
              </Text>
              <Text size="sm">
                <b>Emergency contact:</b> {emp.personal?.emergencyContactName || '—'}
              </Text>
              <Text size="sm">
                <b>Current address:</b> {emp.personal?.currentAddress || '—'}
              </Text>
              <Text size="sm">
                <b>About me:</b> {emp.personal?.aboutMe || '—'}
              </Text>
            </SimpleGrid>
          </Tabs.Panel>

          <Tabs.Panel value="identity">
            {emp.identityDocs.length === 0 ? (
              <Text size="sm" c="dimmed">
                No identity documents on file yet.
              </Text>
            ) : (
              <Stack gap="xs">
                {emp.identityDocs.map((doc, idx) => (
                  <Card key={idx} p="sm" withBorder>
                    <Text fw={600} size="sm">
                      {doc.docTypeKey}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {doc.docNumber || '—'}
                    </Text>
                  </Card>
                ))}
              </Stack>
            )}
          </Tabs.Panel>

          <Tabs.Panel value="bank">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <Text size="sm">
                <b>Bank name:</b> {emp.bank?.bankName || '—'}
              </Text>
              <Text size="sm">
                <b>Account number:</b> {emp.bank?.accountNumber || '—'}
              </Text>
              <Text size="sm">
                <b>IFSC code:</b> {emp.bank?.ifscCode || '—'}
              </Text>
            </SimpleGrid>
          </Tabs.Panel>

          <Tabs.Panel value="documents">
            {emp.documents.length === 0 ? (
              <Text size="sm" c="dimmed">
                No documents attached to your profile.
              </Text>
            ) : (
              <Stack gap="xs">
                {emp.documents.map((d, i) => (
                  <Card key={i} p="sm" withBorder>
                    <Group justify="space-between">
                      <div>
                        <Text fw={600} size="sm">
                          {d.title}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {d.category} · {d.uploadedAt}
                        </Text>
                      </div>
                      <Button
                        size="xs"
                        variant="light"
                        leftSection={<Download size={13} />}
                        onClick={() => handleDownload(d.fileId, d.title)}
                      >
                        Download
                      </Button>
                    </Group>
                  </Card>
                ))}
              </Stack>
            )}
          </Tabs.Panel>
        </Tabs>
      </Card>

      <Modal opened={editOpen} onClose={editModal.close} title="Edit my profile" size="lg">
        <Stack gap="sm">
          <SimpleGrid cols={2}>
            <TextInput
              label="Work phone"
              value={workPhone}
              onChange={(e) => setWorkPhone(e.currentTarget.value)}
            />
            <TextInput
              label="Mobile phone"
              value={personal.mobilePhone || ''}
              onChange={(e) => setPersonal({ ...personal, mobilePhone: e.currentTarget.value })}
            />
            <TextInput
              label="Secondary email"
              value={personal.secondaryEmail || ''}
              onChange={(e) =>
                setPersonal({ ...personal, secondaryEmail: e.currentTarget.value })
              }
            />
            <TextInput
              label="Nationality"
              value={personal.nationality || ''}
              onChange={(e) => setPersonal({ ...personal, nationality: e.currentTarget.value })}
            />
            <TextInput
              label="Bank name"
              value={bank.bankName || ''}
              onChange={(e) => setBank({ ...bank, bankName: e.currentTarget.value })}
            />
            <TextInput
              label="Account number"
              value={bank.accountNumber || ''}
              onChange={(e) => setBank({ ...bank, accountNumber: e.currentTarget.value })}
            />
            <TextInput
              label="IFSC code"
              value={bank.ifscCode || ''}
              onChange={(e) => setBank({ ...bank, ifscCode: e.currentTarget.value })}
            />
          </SimpleGrid>
          <Textarea
            label="Current address"
            value={personal.currentAddress || ''}
            onChange={(e) => setPersonal({ ...personal, currentAddress: e.currentTarget.value })}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={editModal.close}>
              Cancel
            </Button>
            <Button loading={updateMut.isPending} onClick={() => updateMut.mutate()}>
              Save changes
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
