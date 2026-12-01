import { Alert, Badge, Card, Group, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { portalApi } from '@/api/portal.api';

export function EmployeeDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['employee-summary'],
    queryFn: portalApi.getEmployeeSummary,
  });

  const { data: teamData } = useQuery({
    queryKey: ['team-summary'],
    queryFn: portalApi.getTeamSummary,
    enabled: Boolean(data?.viewer.isManager),
  });

  if (isLoading) {
    return (
      <Stack gap="md">
        <Skeleton height={40} width={280} />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Skeleton height={120} />
          <Skeleton height={120} />
        </SimpleGrid>
      </Stack>
    );
  }

  if (error || !data) {
    return (
      <Alert color="red" title="Failed to load Employee Portal">
        Could not reach the WorkDoo backend API.
      </Alert>
    );
  }

  return (
    <Stack gap="lg">
      <div>
        <Group gap="xs">
          <Title order={2}>Welcome, {data.viewer.fullName}</Title>
          <Badge color="teal" variant="light">
            {data.viewer.employeeCode || data.viewer.loginRole}
          </Badge>
          {data.viewer.isManager && <Badge color="indigo">Manager</Badge>}
        </Group>
        <Text c="dimmed" size="sm" mt={4}>
          Shift {data.shiftPolicy.shiftStart} to {data.shiftPolicy.shiftEnd} (
          {data.shiftPolicy.graceMinutes} min grace · {data.shiftPolicy.timezone})
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <Card withBorder p="md" radius="md">
          <Text fw={600}>Attendance & Clock</Text>
          <Text size="sm" c="dimmed" mt={4}>
            {data.phaseStatus}
          </Text>
        </Card>

        <Card withBorder p="md" radius="md">
          <Text fw={600}>Manager Capabilities</Text>
          <Text size="sm" c="dimmed" mt={4}>
            {teamData
              ? teamData.message
              : 'Standard self-service employee view (no direct reports).'}
          </Text>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
