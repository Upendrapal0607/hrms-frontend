import { Card, Stack, Text, ThemeIcon } from '@mantine/core';
import { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card p="xl" withBorder>
      <Stack align="center" gap="xs" py="md" ta="center">
        <ThemeIcon size={48} radius="xl" variant="light" color="gray">
          {icon}
        </ThemeIcon>
        <Text fw={600} size="md" mt={4}>
          {title}
        </Text>
        <Text size="sm" c="dimmed" maw={420}>
          {description}
        </Text>
        {action && <div style={{ marginTop: 8 }}>{action}</div>}
      </Stack>
    </Card>
  );
}
