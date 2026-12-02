import { useState } from 'react';
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Heart, MessageSquarePlus, Search, Sparkles, Trash2 } from 'lucide-react';
import { employeesApi } from '@/api/employees.api';
import { FeedbackItem, feedbackApi } from '@/api/feedbackDocs.api';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/context/AuthContext';

const PRAISE_BADGES = ['Ownership', 'Team Player', 'Customer Champion', 'Craftsmanship', 'Mentor', 'Problem Solver'];

export function FeedbackHub({ portal }: { portal: 'admin' | 'employee' }) {
  const { user } = useAuth();
  const isFullAdmin = user ? ['SYSTEM_ADMIN', 'OWNER', 'HR'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'wall' | 'received' | 'given' | 'all'>(portal === 'admin' ? 'all' : 'wall');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Modal state
  const [composeOpen, setComposeOpen] = useState(false);
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const [fbType, setFbType] = useState<'PRAISE' | 'CONSTRUCTIVE' | 'PEER'>('PRAISE');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE_TO_RECIPIENT' | 'MANAGER_ONLY'>('PUBLIC');
  const [badge, setBadge] = useState<string>('Ownership');
  const [message, setMessage] = useState('');

  const { data: resp } = useQuery({
    queryKey: ['feedback-list', tab, typeFilter, search],
    queryFn: () =>
      feedbackApi.list({
        tab,
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        search: search || undefined,
      }),
  });

  const { data: employeesResp } = useQuery({
    queryKey: ['employees-lookup-fb'],
    queryFn: () => employeesApi.list({ limit: 100, status: 'ACTIVE' }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      feedbackApi.create({
        recipientEmployeeId: recipientId!,
        type: fbType,
        visibility,
        badge: fbType === 'PRAISE' ? badge : null,
        message,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feedback-list'] });
      notifications.show({ title: 'Feedback sent!', message: 'Appreciation recorded cleanly.', color: 'teal' });
      setComposeOpen(false);
      setMessage('');
      setRecipientId(null);
    },
    onError: (err: Error) => notifications.show({ title: 'Could not send', message: err.message, color: 'red' }),
  });

  const likeMutation = useMutation({
    mutationFn: feedbackApi.toggleLike,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feedback-list'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: feedbackApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feedback-list'] });
      notifications.show({ title: 'Removed', message: 'Feedback post deleted.', color: 'gray' });
    },
  });

  const items: FeedbackItem[] = resp?.data || [];

  return (
    <Stack gap="lg">
      <PageHeader
        title={portal === 'admin' ? 'Organizational Praise & Feedback' : 'Praise Wall & Feedback'}
        subtitle="Celebrate wins publicly on the praise wall or share thoughtful private/manager coaching notes."
        actions={
          <Button leftSection={<MessageSquarePlus size={16} />} onClick={() => setComposeOpen(true)}>
            Give Praise / Feedback
          </Button>
        }
      />

      <Group justify="space-between" wrap="wrap">
        <Tabs value={tab} onChange={(v) => setTab((v as typeof tab) || 'wall')}>
          <Tabs.List>
            {portal === 'admin' && <Tabs.Tab value="all">All Org Feedback</Tabs.Tab>}
            <Tabs.Tab value="wall">Public Praise Wall</Tabs.Tab>
            <Tabs.Tab value="received">Received by Me</Tabs.Tab>
            <Tabs.Tab value="given">Given by Me</Tabs.Tab>
          </Tabs.List>
        </Tabs>

        <Group gap="sm">
          <TextInput
            placeholder="Search colleague or message..."
            leftSection={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={240}
          />
          <Select
            w={160}
            value={typeFilter}
            onChange={(v) => setTypeFilter(v || 'ALL')}
            data={[
              { value: 'ALL', label: 'All Types' },
              { value: 'PRAISE', label: 'Praise' },
              { value: 'PEER', label: 'Peer Note' },
              { value: 'CONSTRUCTIVE', label: 'Constructive' },
            ]}
          />
        </Group>
      </Group>

      {items.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={22} />}
          title="No feedback posts yet"
          description="Be the first to recognize a teammate for awesome collaboration!"
          action={
            <Button leftSection={<Sparkles size={15} />} onClick={() => setComposeOpen(true)}>
              Send Praise
            </Button>
          }
        />
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {items.map((item) => {
            const canDelete = isFullAdmin || item.authorUserId === user?.id;
            return (
              <Card key={item._id} withBorder radius="md" p="lg">
                <Group justify="space-between" mb="sm" align="flex-start">
                  <Group gap="sm">
                    <Avatar radius="xl" color="indigo">
                      {item.recipientName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </Avatar>
                    <div>
                      <Text fw={700} size="sm">
                        {item.recipientName}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {item.recipientDepartment || 'Team Member'} · from {item.authorName}
                      </Text>
                    </div>
                  </Group>

                  <Group gap={6}>
                    {item.badge && (
                      <Badge leftSection={<Award size={12} />} color="amber" variant="light">
                        {item.badge}
                      </Badge>
                    )}
                    <Badge size="xs" variant="outline" color={item.visibility === 'PUBLIC' ? 'teal' : 'gray'}>
                      {item.visibility === 'PUBLIC'
                        ? 'Public'
                        : item.visibility === 'MANAGER_ONLY'
                          ? 'Manager Only'
                          : 'Private'}
                    </Badge>
                  </Group>
                </Group>

                <Text size="sm" style={{ whiteSpace: 'pre-wrap' }} mb="md">
                  {item.message}
                </Text>

                <Group justify="space-between">
                  <Group gap="xs">
                    <Button
                      size="xs"
                      radius="xl"
                      variant={item.likedByMe ? 'filled' : 'light'}
                      color="pink"
                      leftSection={<Heart size={13} />}
                      onClick={() => likeMutation.mutate(item._id)}
                    >
                      {item.likeCount} Kudos
                    </Button>
                    <Text size="xs" c="dimmed">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </Group>

                  {canDelete && (
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={() => deleteMutation.mutate(item._id)}
                      aria-label="Delete feedback"
                    >
                      <Trash2 size={14} />
                    </ActionIcon>
                  )}
                </Group>
              </Card>
            );
          })}
        </SimpleGrid>
      )}

      <Modal opened={composeOpen} onClose={() => setComposeOpen(false)} title="Give Praise or Feedback" size="md" centered>
        <Stack gap="md">
          <Select
            label="Colleague"
            searchable
            placeholder="Select employee"
            value={recipientId}
            onChange={setRecipientId}
            data={(employeesResp?.data || []).map((e) => ({
              value: e._id,
              label: `${e.fullName} (${e.department})`,
            }))}
            required
          />
          <Group grow>
            <Select
              label="Type"
              value={fbType}
              onChange={(v) => setFbType((v as typeof fbType) || 'PRAISE')}
              data={[
                { value: 'PRAISE', label: 'Public Praise / Kudos' },
                { value: 'PEER', label: 'Peer Feedback' },
                { value: 'CONSTRUCTIVE', label: 'Constructive Coaching' },
              ]}
            />
            <Select
              label="Visibility"
              value={visibility}
              onChange={(v) => setVisibility((v as typeof visibility) || 'PUBLIC')}
              data={[
                { value: 'PUBLIC', label: 'Public Praise Wall' },
                { value: 'PRIVATE_TO_RECIPIENT', label: 'Private to Recipient' },
                { value: 'MANAGER_ONLY', label: 'Manager & HR Only' },
              ]}
            />
          </Group>

          {fbType === 'PRAISE' && (
            <div>
              <Text size="xs" fw={600} mb={6}>
                Value Badge
              </Text>
              <Chip.Group value={badge} onChange={(v) => setBadge(Array.isArray(v) ? v[0] : v)}>
                <Group gap={6}>
                  {PRAISE_BADGES.map((b) => (
                    <Chip key={b} value={b} size="xs" variant="light">
                      {b}
                    </Chip>
                  ))}
                </Group>
              </Chip.Group>
            </div>
          )}

          <Textarea
            label="Message"
            minRows={4}
            placeholder="Share specific appreciation or helpful context..."
            value={message}
            onChange={(e) => setMessage(e.currentTarget.value)}
            required
          />

          <Group justify="flex-end">
            <Button variant="default" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={createMutation.isPending}
              disabled={!recipientId || message.trim().length < 3}
              onClick={() => createMutation.mutate()}
            >
              Post Feedback
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
