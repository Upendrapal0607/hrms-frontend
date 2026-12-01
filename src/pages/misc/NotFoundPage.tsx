import { Button, Card, Center, Container, Stack, Text, Title } from '@mantine/core';
import { useNavigate } from 'react-router-dom';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <Center mih="70vh">
      <Container size={440}>
        <Card withBorder p="xl" radius="md">
          <Stack gap="sm">
            <Title order={3}>404 · Page not found</Title>
            <Text size="sm" c="dimmed">
              The route you requested does not exist.
            </Text>
            <Button mt="sm" onClick={() => navigate('/', { replace: true })}>
              Go home
            </Button>
          </Stack>
        </Card>
      </Container>
    </Center>
  );
}
