import { Alert, Badge, Group, Stack, Text, Title } from '@mantine/core';

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
  phaseModule: string;
}

export function ModulePlaceholderPage({
  title,
  description,
  phaseModule,
}: ModulePlaceholderPageProps) {
  return (
    <Stack gap="md">
      <Group gap="xs">
        <Title order={2}>{title}</Title>
        <Badge variant="outline" color="indigo">
          {phaseModule}
        </Badge>
      </Group>
      <Text c="dimmed" size="sm">
        {description}
      </Text>
      <Alert color="blue" variant="light" title="Scheduled for Phase 3">
        Route protection, layout shell, and RBAC guards are active. Business CRUD and
        workflows for this module will be implemented incrementally in Phase 3.
      </Alert>
    </Stack>
  );
}
