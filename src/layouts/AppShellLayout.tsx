import {
  ActionIcon,
  AppShell,
  Avatar,
  Badge,
  Burger,
  Group,
  Menu,
  NavLink,
  ScrollArea,
  Text,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { ArrowLeftRight, LogOut, Moon, Sun } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  ADMIN_NAV_GROUPS,
  EMPLOYEE_NAV_GROUPS,
  filterNavGroups,
} from './navigation';

interface AppShellLayoutProps {
  portal: 'admin' | 'employee';
}

export function AppShellLayout({ portal }: AppShellLayoutProps) {
  const [opened, { toggle, close }] = useDisclosure();
  const { user, logout, canAccessAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();

  if (!user) return null;

  const rawGroups = portal === 'admin' ? ADMIN_NAV_GROUPS : EMPLOYEE_NAV_GROUPS;
  const navGroups = filterNavGroups(rawGroups, user);

  const initials = user.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 250, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Text fw={700} size="lg">
              WorkDoo
            </Text>
            <Badge variant="light" color={portal === 'admin' ? 'indigo' : 'teal'}>
              {portal === 'admin' ? 'Admin' : 'Employee'}
            </Badge>
          </Group>

          <Group gap="sm">
            <ActionIcon
              variant="subtle"
              aria-label="Toggle color scheme"
              onClick={() => toggleColorScheme()}
            >
              {colorScheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </ActionIcon>

            <Menu shadow="md" width={220} position="bottom-end">
              <Menu.Target>
                <Avatar
                  radius="xl"
                  color="indigo"
                  style={{ cursor: 'pointer' }}
                  aria-label="User menu"
                >
                  {initials}
                </Avatar>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>
                  {user.fullName} · {user.loginRole}
                </Menu.Label>
                {canAccessAdmin && user.hasEmployeeProfile && portal === 'admin' && (
                  <Menu.Item
                    leftSection={<ArrowLeftRight size={14} />}
                    onClick={() => navigate('/hr/employee')}
                  >
                    My portal
                  </Menu.Item>
                )}
                {canAccessAdmin && portal === 'employee' && (
                  <Menu.Item
                    leftSection={<ArrowLeftRight size={14} />}
                    onClick={() => navigate('/hr/admin')}
                  >
                    Admin console
                  </Menu.Item>
                )}
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={<LogOut size={14} />}
                  onClick={handleSignOut}
                >
                  Sign out
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <AppShell.Section grow component={ScrollArea}>
          {navGroups.map((group) => (
            <div key={group.group} style={{ marginBottom: 12 }}>
              <Text size="xs" fw={600} c="dimmed" tt="uppercase" px="sm" mb={4}>
                {group.group}
              </Text>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  label={
                    portal === 'admin' && user.loginRole === 'FINANCE' && item.path === '/hr/admin/performance/reviews'
                      ? 'Ratings summary'
                      : item.label
                  }
                  active={location.pathname === item.path}
                  onClick={() => {
                    navigate(item.path);
                    close();
                  }}
                />
              ))}
            </div>
          ))}
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
