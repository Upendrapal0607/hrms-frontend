import { Alert, Badge, Button, Card, Group, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { portalApi } from '@/api/portal.api';
import { useAuth } from '@/context/AuthContext';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: portalApi.getAdminSummary,
  });

  if (isLoading) {
    return (
      <Stack gap="md">
        <Skeleton height={40} width={260} />
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
          <Skeleton height={100} />
          <Skeleton height={100} />
          <Skeleton height={100} />
          <Skeleton height={100} />
        </SimpleGrid>
      </Stack>
    );
  }

  if (error || !data) {
    return (
      <Alert color="red" title="Failed to load Admin overview">
        Could not reach the WorkDoo backend API. Verify the backend server is running.
      </Alert>
    );
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between">
        <div>
          <Group gap="xs">
            <Title order={2}>Overview</Title>
            <Badge variant="light">{data.viewerRole}</Badge>
          </Group>
          <Text c="dimmed" size="sm">
            Today's workforce at a glance ({user?.fullName}).
          </Text>
        </div>

        {data.capabilities.canOnboard && (
          <Button onClick={() => navigate('/hr/admin/onboard')}>
            Onboard employee
          </Button>
        )}
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
        <Card withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Seeded Accounts
          </Text>
          <Title order={2} mt={4}>
            {data.metrics.totalAccounts}
          </Title>
          <Text size="xs" c="dimmed">
            Active system users
          </Text>
        </Card>

        <Card withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Present today
          </Text>
          <Title order={2} mt={4}>
            {data.metrics.presentToday}
          </Title>
          <Text size="xs" c="dimmed">
            Clocked in today
          </Text>
        </Card>

        <Card withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Working now
          </Text>
          <Title order={2} mt={4}>
            {data.metrics.workingNow}
          </Title>
          <Text size="xs" c="dimmed">
            Clock still running
          </Text>
        </Card>

        {!data.restrictedFinanceView && (
          <Card withBorder p="md" radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              On leave
            </Text>
            <Title order={2} mt={4}>
              {data.metrics.onLeave ?? 0}
            </Title>
            <Text size="xs" c="dimmed">
              Away today
            </Text>
          </Card>
        )}
      </SimpleGrid>

      <Alert color="indigo" variant="light" title="Phase 2 Foundation Verified">
        <Text size="sm">
          {data.phaseStatus}. RBAC capabilities active for <b>{data.viewerRole}</b>:{' '}
          Onboard={String(data.capabilities.canOnboard)}, Settings=
          {String(data.capabilities.canAccessSettings)}, Payroll=
          {String(data.capabilities.canManagePayroll)}.
        </Text>
      </Alert>
    </Stack>
  );
}
