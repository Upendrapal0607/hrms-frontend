import { Badge, Button, Card, Container, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { portalApi } from '@/api/portal.api';
import { useAuth } from '@/context/AuthContext';

export function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: portalApi.getHealth,
    retry: 1,
  });

  return (
    <Container size="md" py={60}>
      <Stack gap="xl">
        <Group justify="space-between">
          <Group gap="xs">
            <Title order={3}>WorkDoo</Title>
            <Badge variant="light" color="indigo">
              Self-Hosted HRMS
            </Badge>
          </Group>
          <Group>
            <Button variant="subtle" onClick={() => navigate('/careers')}>
              Careers
            </Button>
            {isAuthenticated && user ? (
              <Button onClick={() => navigate(user.defaultRoute)}>Open Portal</Button>
            ) : (
              <Button onClick={() => navigate('/login')}>Sign in</Button>
            )}
          </Group>
        </Group>

        <Stack gap="sm" py="md">
          <Title order={1}>HR software you buy once, and own for good.</Title>
          <Text size="lg" c="dimmed">
            Self-hosted attendance, leave, payroll, expenses, assets, letters, hiring,
            performance, and exits running on your own cloud and PostgreSQL database.
          </Text>
          <Group mt="sm">
            <Button size="md" onClick={() => navigate(user ? user.defaultRoute : '/login')}>
              {user ? 'Go to Workspace' : 'Sign in to WorkDoo'}
            </Button>
            <Button size="md" variant="outline" onClick={() => navigate('/careers')}>
              View Open Positions
            </Button>
          </Group>
        </Stack>

        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <Card withBorder padding="lg" radius="md">
            <Text fw={600}>Your Data, Your Cloud</Text>
            <Text size="sm" c="dimmed" mt={4}>
              Zero per-employee fees and zero shared multi-tenant databases.
            </Text>
          </Card>
          <Card withBorder padding="lg" radius="md">
            <Text fw={600}>Strict RBAC & Audit</Text>
            <Text size="sm" c="dimmed" mt={4}>
              Server-enforced permissions across Employee, Manager, HR, Finance, and Owner roles.
            </Text>
          </Card>
          <Card withBorder padding="lg" radius="md">
            <Text fw={600}>Backend Connectivity</Text>
            <Text size="sm" c={health?.status === 'ok' ? 'teal' : 'orange'} mt={4}>
              {health
                ? `API ${health.version} (${health.database.type}: ${health.database.status})`
                : 'Checking API...'}
            </Text>
          </Card>
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
