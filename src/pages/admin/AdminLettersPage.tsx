import { useRef, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  FileInput,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eraser, FileBadge, FileCheck2, Plus, Search, X } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { filesApi } from '@/api/files.api';
import { LetterItem, LetterRequestItem, lettersApi } from '@/api/ops.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { StatsCard } from '@/components/StatsCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

const LETTER_TEMPLATES: Record<LetterItem['type'], { title: string; subject: string; body: string }> = {
  BONAFIDE: {
    title: 'Bonafide Employment Certificate',
    subject: 'To Whom It May Concern — Employment Verification',
    body: 'This is to certify that the named employee is currently employed on a full-time basis with our organization in good standing. This certificate is issued upon request for official verification purposes.',
  },
  EXPERIENCE: {
    title: 'Experience Certificate',
    subject: 'Experience & Conduct Certificate',
    body: 'This certifies the tenure, role contributions, and exemplary conduct of the employee during their service with our organization. We wish them continued success.',
  },
  OFFER: {
    title: 'Official Offer Letter',
    subject: 'Offer of Full-Time Employment',
    body: 'We are delighted to extend this formal offer of employment. Your compensation, benefits, and reporting structure are aligned with our onboarding schedule.',
  },
  APPOINTMENT: {
    title: 'Appointment Letter',
    subject: 'Confirmation of Appointment',
    body: 'Further to your acceptance of our offer, we formally confirm your appointment to the role noted above subject to standard company policies.',
  },
  INCREMENT: {
    title: 'Compensation Revision Letter',
    subject: 'Annual Compensation Revision',
    body: 'In recognition of your valuable contributions and performance milestones, we are pleased to confirm an upward revision to your compensation package effective immediately.',
  },
  RELIEVING: {
    title: 'Relieving Letter',
    subject: 'Acceptance of Resignation & Relieving',
    body: 'This confirms that the employee has been relieved from duties following completion of their notice period and handover clearances.',
  },
  ADDRESS_PROOF: {
    title: 'Address Verification Letter',
    subject: 'Employment & Residence Confirmation',
    body: 'This confirms the residential address on file in our HR records for banking and civic verification purposes.',
  },
  CUSTOM: {
    title: 'Custom HR Letter',
    subject: 'Official HR Communication',
    body: 'Custom official correspondence issued by People & HR.',
  },
};

export function AdminLettersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string | null>('issued');
  const [search, setSearch] = useState('');

  const [issueOpen, setIssueOpen] = useState(false);
  const [linkedReqId, setLinkedReqId] = useState<string | null>(null);
  const [empId, setEmpId] = useState<string | null>(null);
  const [letterType, setLetterType] = useState<LetterItem['type']>('BONAFIDE');
  const [title, setTitle] = useState(LETTER_TEMPLATES.BONAFIDE.title);
  const [subject, setSubject] = useState(LETTER_TEMPLATES.BONAFIDE.subject);
  const [bodyContent, setBodyContent] = useState(LETTER_TEMPLATES.BONAFIDE.body);
  const [signatoryName, setSignatoryName] = useState(user?.fullName || 'HR Director');
  const [signatoryTitle, setSignatoryTitle] = useState('Head of People & HR');
  const [sigFile, setSigFile] = useState<File | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasCanvasSig, setHasCanvasSig] = useState(false);

  const { data: letters = [] } = useQuery({
    queryKey: ['admin-letters', search],
    queryFn: () => lettersApi.list({ search: search || undefined }),
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['admin-letter-requests'],
    queryFn: () => lettersApi.listRequests(),
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-letters'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
  });

  const issueMutation = useMutation({
    mutationFn: async () => {
      let sigFileId: string | null = null;
      if (sigFile) {
        const up = await filesApi.upload(sigFile);
        sigFileId = up.id;
      }
      const sigDataUrl = hasCanvasSig && canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
      return lettersApi.issue({
        employeeId: empId!,
        type: letterType,
        title,
        subject,
        bodyContent,
        signatoryName,
        signatoryTitle,
        signatureFileId: sigFileId,
        signatureDataUrl: sigDataUrl,
        linkedRequestId: linkedReqId,
      });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['admin-letters'] });
      queryClient.invalidateQueries({ queryKey: ['admin-letter-requests'] });
      notifications.show({
        title: `Issued ${created.letterNumber}`,
        message: 'Letter generated with downloadable PDF.',
        color: 'teal',
      });
      setIssueOpen(false);
      setLinkedReqId(null);
      setHasCanvasSig(false);
    },
    onError: (err: Error) => notifications.show({ title: 'Issue failed', message: err.message, color: 'red' }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => lettersApi.rejectRequest(id, 'Declined by HR'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-letter-requests'] });
      notifications.show({ title: 'Rejected', message: 'Letter request declined.', color: 'gray' });
    },
  });

  const applyTemplate = (t: LetterItem['type']) => {
    setLetterType(t);
    setTitle(LETTER_TEMPLATES[t].title);
    setSubject(LETTER_TEMPLATES[t].subject);
    setBodyContent(LETTER_TEMPLATES[t].body);
  };

  const openFromRequest = (req: LetterRequestItem) => {
    setLinkedReqId(req._id);
    setEmpId(req.employeeId);
    applyTemplate(req.type);
    setIssueOpen(true);
  };

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    setHasCanvasSig(false);
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const rect = c.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    setIsDrawing(true);
    setHasCanvasSig(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const pendingReqCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <Stack gap="lg">
      <PageHeader
        title="HR Letters & Certificates"
        subtitle="Generate sequentially numbered letters (LTR-YYYY-NNNN) with digital signature and instant PDF download."
        actions={
          <Button
            leftSection={<Plus size={16} />}
            onClick={() => {
              setLinkedReqId(null);
              setIssueOpen(true);
            }}
          >
            Issue Letter
          </Button>
        }
      />

      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
        <StatsCard label="Issued Letters" value={letters.length} icon={<FileCheck2 size={18} />} />
        <StatsCard label="Pending Requests" value={pendingReqCount} color="amber" icon={<FileBadge size={18} />} />
        <StatsCard label="Templates Available" value={Object.keys(LETTER_TEMPLATES).length} color="indigo" icon={<FileCheck2 size={18} />} />
      </SimpleGrid>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="issued">Issued Letters ({letters.length})</Tabs.Tab>
          <Tabs.Tab value="requests">
            Employee Requests{' '}
            {pendingReqCount > 0 && (
              <Badge ml={6} size="xs" color="red">
                {pendingReqCount}
              </Badge>
            )}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="issued">
          <Stack gap="md">
            <TextInput
              placeholder="Search letter number, employee, or title..."
              leftSection={<Search size={15} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              w={300}
            />

            {letters.length === 0 ? (
              <EmptyState icon={<FileCheck2 size={22} />} title="No letters issued yet" description="Click Issue Letter to generate a signed PDF certificate." />
            ) : (
              <Table.ScrollContainer minWidth={720}>
                <Table verticalSpacing="sm" highlightOnHover withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Ref #</Table.Th>
                      <Table.Th>Employee</Table.Th>
                      <Table.Th>Type / Title</Table.Th>
                      <Table.Th>Signatory</Table.Th>
                      <Table.Th>Issued Date</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>PDF</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {letters.map((l) => (
                      <Table.Tr key={l._id}>
                        <Table.Td fw={700}>{l.letterNumber}</Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={600}>
                            {l.employeeName}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {l.employeeCode} · {l.department}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge size="xs" variant="light" mr={6}>
                            {l.type}
                          </Badge>
                          <Text span size="sm">
                            {l.title}
                          </Text>
                        </Table.Td>
                        <Table.Td>{l.signatoryName}</Table.Td>
                        <Table.Td>{new Date(l.issuedAt).toLocaleDateString()}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          <Button
                            size="xs"
                            variant="light"
                            leftSection={<Download size={14} />}
                            onClick={() => filesApi.triggerDownload(`/letters/${l._id}/pdf`, `${l.letterNumber}.pdf`)}
                          >
                            PDF
                          </Button>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="requests">
          {requests.length === 0 ? (
            <EmptyState icon={<FileBadge size={22} />} title="No letter requests" description="Employee letter requests appear here." />
          ) : (
            <Table.ScrollContainer minWidth={660}>
              <Table verticalSpacing="sm" withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Employee</Table.Th>
                    <Table.Th>Type</Table.Th>
                    <Table.Th>Purpose</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {requests.map((r) => (
                    <Table.Tr key={r._id}>
                      <Table.Td fw={600}>{r.employeeName}</Table.Td>
                      <Table.Td>{r.type}</Table.Td>
                      <Table.Td>{r.purpose}</Table.Td>
                      <Table.Td>
                        <StatusBadge status={r.status} />
                      </Table.Td>
                      <Table.Td style={{ textAlign: 'right' }}>
                        {r.status === 'PENDING' && (
                          <Group gap="xs" justify="flex-end">
                            <Button size="xs" color="teal" variant="light" onClick={() => openFromRequest(r)}>
                              Generate & Issue
                            </Button>
                            <Button
                              size="xs"
                              color="red"
                              variant="light"
                              leftSection={<X size={14} />}
                              onClick={() => rejectMutation.mutate(r._id)}
                            >
                              Decline
                            </Button>
                          </Group>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal opened={issueOpen} onClose={() => setIssueOpen(false)} title="Issue Signed HR Letter (PDF)" size="lg" centered>
        <Stack gap="sm">
          <Group grow>
            <Select
              label="Recipient Employee"
              searchable
              value={empId}
              onChange={setEmpId}
              data={(employeesResp?.data || []).map((e) => ({ value: e._id, label: `${e.employeeCode} — ${e.fullName}` }))}
              required
            />
            <Select
              label="Template Type"
              value={letterType}
              onChange={(v) => v && applyTemplate(v as LetterItem['type'])}
              data={Object.keys(LETTER_TEMPLATES)}
            />
          </Group>
          <TextInput label="Document Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required />
          <TextInput label="Subject Line" value={subject} onChange={(e) => setSubject(e.currentTarget.value)} required />
          <Textarea label="Letter Body" minRows={4} value={bodyContent} onChange={(e) => setBodyContent(e.currentTarget.value)} required />
          <Group grow>
            <TextInput label="Signatory Name" value={signatoryName} onChange={(e) => setSignatoryName(e.currentTarget.value)} required />
            <TextInput label="Signatory Title" value={signatoryTitle} onChange={(e) => setSignatoryTitle(e.currentTarget.value)} />
          </Group>

          <Card withBorder p="sm" radius="md">
            <Group justify="space-between" mb={6}>
              <Text size="xs" fw={600}>
                Draw Signatory Signature (embedded into PDF)
              </Text>
              <Button size="xs" variant="subtle" leftSection={<Eraser size={13} />} onClick={clearCanvas}>
                Clear
              </Button>
            </Group>
            <canvas
              ref={canvasRef}
              width={440}
              height={90}
              style={{
                border: '1px dashed var(--mantine-color-default-border)',
                borderRadius: 6,
                background: '#ffffff',
                cursor: 'crosshair',
                width: '100%',
                height: 90,
              }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={() => setIsDrawing(false)}
              onMouseLeave={() => setIsDrawing(false)}
            />
          </Card>

          <FileInput label="Or upload signature image (PNG/JPG)" accept="image/*" value={sigFile} onChange={setSigFile} />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setIssueOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={issueMutation.isPending}
              disabled={!empId || !title.trim() || bodyContent.trim().length < 10}
              onClick={() => issueMutation.mutate()}
            >
              Issue & Generate PDF
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
