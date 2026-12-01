import { Button, Card, Center, Container, Stack, Text, Title } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export function UnauthorizedPage({ reason }: { reason?: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <Center mih="70vh">
      <Container size={460}>
        <Card withBorder p="xl" radius="md">
          <Stack gap="sm">
            <Title order={3} c="red">
              403 · Access Denied
            </Title>
            <Text size="sm" c="dimmed">
              {reason || 'You do not have permission to view this page.'}
            </Text>
            <Button
              mt="sm"
              onClick={() => navigate(user ? user.defaultRoute : '/login', { replace: true })}
            >
              Return to my workspace
            </Button>
          </Stack>
        </Card>
      </Container>
    </Center>
  );
}
