import { Card, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { ReactNode } from 'react';

interface StatsCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  color?: string;
  onClick?: () => void;
}

export function StatsCard({
  label,
  value,
  subtitle,
  icon,
  color = 'brand',
  onClick,
}: StatsCardProps) {
  return (
    <Card
      p="md"
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 140ms ease, box-shadow 140ms ease',
      }}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Stack gap={4}>
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" style={{ letterSpacing: '0.04em' }}>
            {label}
          </Text>
          <Text
            fw={700}
            size="1.65rem"
            lh={1.15}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {value}
          </Text>
          {subtitle && (
            <Text size="xs" c="dimmed">
              {subtitle}
            </Text>
          )}
        </Stack>
        <ThemeIcon variant="light" color={color} size={42} radius="md">
          {icon}
        </ThemeIcon>
      </Group>
    </Card>
  );
}
