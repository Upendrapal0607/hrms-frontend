import { Breadcrumbs, Anchor, Group, Stack, Text, Title } from '@mantine/core';
import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

interface Crumb {
  label: string;
  path?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: Crumb[];
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, breadcrumbs, actions }: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <Stack gap={6} mb="lg">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs separator="·" styles={{ separator: { opacity: 0.5 } }}>
          {breadcrumbs.map((c, idx) =>
            c.path ? (
              <Anchor
                key={idx}
                size="xs"
                c="dimmed"
                onClick={() => navigate(c.path!)}
                style={{ cursor: 'pointer' }}
              >
                {c.label}
              </Anchor>
            ) : (
              <Text key={idx} size="xs" c="dimmed" fw={500}>
                {c.label}
              </Text>
            ),
          )}
        </Breadcrumbs>
      )}
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
        <div>
          <Title order={2} style={{ letterSpacing: '-0.02em' }}>
            {title}
          </Title>
          {subtitle && (
            <Text size="sm" c="dimmed" mt={2}>
              {subtitle}
            </Text>
          )}
        </div>
        {actions && <Group gap="xs">{actions}</Group>}
      </Group>
    </Stack>
  );
}
