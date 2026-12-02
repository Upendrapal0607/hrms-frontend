import { useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  FileInput,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, Eye, FileText, Plus, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { CompanyDocumentItem, documentsApi } from '@/api/feedbackDocs.api';
import { filesApi } from '@/api/files.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/context/AuthContext';

export function DocumentsHub({ portal }: { portal: 'admin' | 'employee' }) {
  const { user } = useAuth();
  const isFullAdmin = user ? ['SYSTEM_ADMIN', 'OWNER', 'HR'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [pendingOnly, setPendingOnly] = useState(false);

  // Reader & acknowledgement modal
  const [activeDoc, setActiveDoc] = useState<CompanyDocumentItem | null>(null);

  // Acknowledgements report modal (HR)
  const [ackDocId, setAckDocId] = useState<string | null>(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CompanyDocumentItem['category']>('POLICY');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [version, setVersion] = useState('1.0');
  const [targetRole, setTargetRole] = useState<CompanyDocumentItem['targetRole']>('ALL');
  const [targetEmployeeId, setTargetEmployeeId] = useState<string | null>(null);
  const [requiresAck, setRequiresAck] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const { data: docs = [] } = useQuery({
    queryKey: ['documents-list', categoryFilter, search, pendingOnly, portal],
    queryFn: () =>
      documentsApi.list({
        category: categoryFilter === 'ALL' ? undefined : categoryFilter,
        search: search || undefined,
        pendingAckOnly: pendingOnly || undefined,
        includeUnpublished: portal === 'admin',
      }),
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-docs'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
    enabled: isFullAdmin,
  });

  const { data: ackReport } = useQuery({
    queryKey: ['doc-ack-report', ackDocId],
    queryFn: () => documentsApi.listAcknowledgements(ackDocId!),
    enabled: Boolean(ackDocId),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      let uploaded: { id: string; originalName: string; mimeType: string; sizeBytes: number } | null = null;
      if (uploadFile) {
        uploaded = await filesApi.upload(uploadFile);
      }
      return documentsApi.create({
        title,
        category,
        description,
        content: content.trim() || null,
        fileId: uploaded?.id || null,
        fileName: uploaded?.originalName || null,
        mimeType: uploaded?.mimeType || null,
        sizeBytes: uploaded?.sizeBytes || null,
        targetRole,
        targetEmployeeId: targetRole === 'SPECIFIC_EMPLOYEE' ? targetEmployeeId : null,
        requiresAcknowledgement: requiresAck,
        isPublished,
        version,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents-list'] });
      notifications.show({ title: 'Document published', message: `"${title}" is now available.`, color: 'teal' });
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setContent('');
      setUploadFile(null);
    },
    onError: (err: Error) => notifications.show({ title: 'Publish failed', message: err.message, color: 'red' }),
  });

  const ackMutation = useMutation({
    mutationFn: documentsApi.acknowledge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents-list'] });
      notifications.show({ title: 'Policy acknowledged', message: 'Timestamped sign-off recorded.', color: 'teal' });
      setActiveDoc((prev) => (prev ? { ...prev, acknowledgedByMe: true } : null));
    },
    onError: (err: Error) => notifications.show({ title: 'Acknowledgement failed', message: err.message, color: 'red' }),
  });

  const deleteMutation = useMutation({
    mutationFn: documentsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents-list'] });
      notifications.show({ title: 'Deleted', message: 'Document removed.', color: 'gray' });
    },
  });

  const pendingAckCount = docs.filter((d) => d.requiresAcknowledgement && !d.acknowledgedByMe).length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Documents & Policies"
        subtitle="Central repository for handbooks, HR policies, compliance guidelines, and employee acknowledgements."
        actions={
          portal === 'admin' && isFullAdmin ? (
            <Button leftSection={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
              Publish Document
            </Button>
          ) : null
        }
      />

      {pendingAckCount > 0 && (
        <Alert color="amber" icon={<ShieldCheck size={18} />} title={`${pendingAckCount} Policy Acknowledgement(s) Pending`}>
          Please read and acknowledge mandatory company policies to keep your compliance record up to date.
        </Alert>
      )}

      <Group justify="space-between" wrap="wrap">
        <Group gap="sm">
          <TextInput
            placeholder="Search policies or handbooks..."
            leftSection={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={260}
          />
          <Select
            w={180}
            value={categoryFilter}
            onChange={(v) => setCategoryFilter(v || 'ALL')}
            data={[
              { value: 'ALL', label: 'All Categories' },
              { value: 'HANDBOOK', label: 'Handbook' },
              { value: 'POLICY', label: 'Policy' },
              { value: 'COMPLIANCE', label: 'Compliance' },
              { value: 'TEMPLATE', label: 'Template' },
              { value: 'EMPLOYEE_DOC', label: 'Employee Document' },
            ]}
          />
        </Group>
        <Switch
          label="Pending my acknowledgement"
          checked={pendingOnly}
          onChange={(e) => setPendingOnly(e.currentTarget.checked)}
        />
      </Group>

      {docs.length === 0 ? (
        <EmptyState icon={<FileText size={22} />} title="No documents found" description="No published documents match your filter criteria." />
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
          {docs.map((d) => (
            <Card key={d._id} withBorder radius="md" p="lg" style={{ display: 'flex', flexDirection: 'column' }}>
              <Group justify="space-between" mb="xs">
                <Badge variant="light" color="indigo">
                  {d.category} · v{d.version}
                </Badge>
                {d.requiresAcknowledgement && (
                  <Badge color={d.acknowledgedByMe ? 'teal' : 'amber'} variant="light">
                    {d.acknowledgedByMe ? 'Acknowledged' : 'Action Required'}
                  </Badge>
                )}
              </Group>

              <Group gap="xs" mb={6}>
                <FileText size={18} />
                <Text fw={700} size="md">
                  {d.title}
                </Text>
              </Group>

              <Text size="sm" c="dimmed" mb="md" style={{ flex: 1 }}>
                {d.description || 'Company policy & guidelines'}
              </Text>

              <Divider mb="sm" />

              <Group justify="space-between">
                <Group gap="xs">
                  <Button size="xs" variant="light" leftSection={<Eye size={14} />} onClick={() => setActiveDoc(d)}>
                    {d.requiresAcknowledgement && !d.acknowledgedByMe ? 'Read & Sign' : 'Read'}
                  </Button>
                  {d.fileId && (
                    <Button
                      size="xs"
                      variant="default"
                      leftSection={<Download size={14} />}
                      onClick={() => filesApi.triggerDownload(`/files/${d.fileId}/download`, d.fileName || d.title)}
                    >
                      File
                    </Button>
                  )}
                </Group>

                {portal === 'admin' && isFullAdmin && (
                  <Group gap={4}>
                    {d.requiresAcknowledgement && (
                      <ActionIcon
                        variant="subtle"
                        color="indigo"
                        onClick={() => setAckDocId(d._id)}
                        aria-label="View acknowledgements"
                      >
                        <Users size={15} />
                      </ActionIcon>
                    )}
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={() => deleteMutation.mutate(d._id)}
                      aria-label="Delete document"
                    >
                      <Trash2 size={15} />
                    </ActionIcon>
                  </Group>
                )}
              </Group>
            </Card>
          ))}
        </SimpleGrid>
      )}

      <Modal
        opened={Boolean(activeDoc)}
        onClose={() => setActiveDoc(null)}
        title={activeDoc ? `${activeDoc.title} (v${activeDoc.version})` : ''}
        size="lg"
        centered
      >
        {activeDoc && (
          <Stack gap="md">
            <Group gap="xs">
              <Badge variant="light">{activeDoc.category}</Badge>
              <Text size="xs" c="dimmed">
                Published by {activeDoc.uploadedByName} on {new Date(activeDoc.createdAt).toLocaleDateString()}
              </Text>
            </Group>
            {activeDoc.content ? (
              <Card withBorder p="md" bg="var(--mantine-color-body)">
                <Text size="sm" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                  {activeDoc.content}
                </Text>
              </Card>
            ) : (
              <Text size="sm" c="dimmed">
                Download the attached document below to review full details.
              </Text>
            )}
            <Group justify="space-between" mt="sm">
              {activeDoc.fileId ? (
                <Button
                  variant="default"
                  leftSection={<Download size={15} />}
                  onClick={() =>
                    filesApi.triggerDownload(`/files/${activeDoc.fileId}/download`, activeDoc.fileName || activeDoc.title)
                  }
                >
                  Download {activeDoc.fileName || 'Attachment'}
                </Button>
              ) : (
                <div />
              )}
              {activeDoc.requiresAcknowledgement && (
                <Button
                  color="teal"
                  leftSection={<CheckCircle2 size={16} />}
                  disabled={activeDoc.acknowledgedByMe}
                  loading={ackMutation.isPending}
                  onClick={() => ackMutation.mutate(activeDoc._id)}
                >
                  {activeDoc.acknowledgedByMe ? 'Acknowledged' : 'I Have Read & Acknowledge'}
                </Button>
              )}
            </Group>
          </Stack>
        )}
      </Modal>

      <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Publish Company Document / Policy" size="lg" centered>
        <Stack gap="sm">
          <TextInput label="Document Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required />
          <Group grow>
            <Select
              label="Category"
              value={category}
              onChange={(v) => setCategory((v as CompanyDocumentItem['category']) || 'POLICY')}
              data={['POLICY', 'HANDBOOK', 'COMPLIANCE', 'TEMPLATE', 'EMPLOYEE_DOC']}
            />
            <TextInput label="Version" value={version} onChange={(e) => setVersion(e.currentTarget.value)} />
          </Group>
          <Group grow>
            <Select
              label="Audience"
              value={targetRole}
              onChange={(v) => setTargetRole((v as CompanyDocumentItem['targetRole']) || 'ALL')}
              data={[
                { value: 'ALL', label: 'All Employees' },
                { value: 'MANAGERS', label: 'Managers & Above' },
                { value: 'HR_FINANCE', label: 'HR & Finance' },
                { value: 'SPECIFIC_EMPLOYEE', label: 'Specific Employee' },
              ]}
            />
            {targetRole === 'SPECIFIC_EMPLOYEE' && (
              <Select
                label="Target Employee"
                searchable
                value={targetEmployeeId}
                onChange={setTargetEmployeeId}
                data={(employeesResp?.data || []).map((e) => ({ value: e._id, label: e.fullName }))}
              />
            )}
          </Group>
          <TextInput label="Short Summary" value={description} onChange={(e) => setDescription(e.currentTarget.value)} />
          <Textarea
            label="Readable Policy Text (optional if attaching file)"
            minRows={4}
            value={content}
            onChange={(e) => setContent(e.currentTarget.value)}
          />
          <FileInput label="Attach PDF / DOCX (optional)" value={uploadFile} onChange={setUploadFile} />
          <Group gap="lg" mt="xs">
            <Switch label="Require employee acknowledgement" checked={requiresAck} onChange={(e) => setRequiresAck(e.currentTarget.checked)} />
            <Switch label="Publish immediately" checked={isPublished} onChange={(e) => setIsPublished(e.currentTarget.checked)} />
          </Group>
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button loading={createMutation.isPending} disabled={!title.trim()} onClick={() => createMutation.mutate()}>
              Publish Document
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={Boolean(ackDocId)}
        onClose={() => setAckDocId(null)}
        title={`Acknowledgement Tracking — ${ackReport?.title || ''}`}
        size="lg"
        centered
      >
        {ackReport && (
          <Stack gap="md">
            <Group gap="md">
              <Badge color="teal" size="lg">
                {ackReport.acknowledged.length} Acknowledged
              </Badge>
              <Badge color="amber" size="lg">
                {ackReport.pendingEmployees.length} Pending
              </Badge>
            </Group>
            <Table verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Employee</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Timestamp</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {ackReport.acknowledged.map((a) => (
                  <Table.Tr key={a.userId}>
                    <Table.Td>{a.fullName}</Table.Td>
                    <Table.Td>
                      <Badge color="teal" size="xs">
                        Signed
                      </Badge>
                    </Table.Td>
                    <Table.Td>{new Date(a.acknowledgedAt).toLocaleString()}</Table.Td>
                  </Table.Tr>
                ))}
                {ackReport.pendingEmployees.map((p) => (
                  <Table.Tr key={p._id}>
                    <Table.Td>{p.fullName}</Table.Td>
                    <Table.Td>
                      <Badge color="amber" size="xs">
                        Pending
                      </Badge>
                    </Table.Td>
                    <Table.Td>—</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
