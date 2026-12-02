import { Badge } from '@mantine/core';

const STATUS_COLOR_MAP: Record<string, string> = {
  ACTIVE: 'teal',
  APPROVED: 'teal',
  PAID: 'teal',
  ISSUED: 'teal',
  DONE: 'teal',
  COMPLETED: 'teal',
  AVAILABLE: 'teal',
  ACKNOWLEDGED: 'teal',
  ON_TRACK: 'teal',
  PRESENT: 'teal',
  HIRED: 'teal',
  PENDING: 'yellow',
  PENDING_APPROVAL: 'yellow',
  PENDING_MANAGER: 'yellow',
  PENDING_FINAL: 'yellow',
  DRAFT: 'gray',
  IN_NOTICE: 'blue',
  IN_REPAIR: 'orange',
  SETTLEMENT: 'indigo',
  LOCKED: 'indigo',
  FINALISED: 'indigo',
  ASSIGNED: 'indigo',
  CALIBRATION: 'violet',
  LATE: 'orange',
  AT_RISK: 'orange',
  ON_HOLD: 'orange',
  INACTIVE: 'gray',
  CANCELLED: 'gray',
  REJECTED: 'red',
  REVOKED: 'red',
  LOST: 'red',
  RETIRED: 'gray',
  ABSENT: 'red',
  BEHIND: 'red',
  CLOSED: 'gray',
  OPEN: 'teal',
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toUpperCase().replace(/\s+/g, '_');
  const color = STATUS_COLOR_MAP[key] || 'gray';
  return (
    <Badge color={color} variant="light" size="sm" fw={600}>
      {status.replace(/_/g, ' ')}
    </Badge>
  );
}
