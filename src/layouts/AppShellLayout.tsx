import {
  ActionIcon,
  AppShell,
  Avatar,
  Badge,
  Box,
  Burger,
  Button,
  Divider,
  Group,
  Kbd,
  Menu,
  Modal,
  NavLink,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  UnstyledButton,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure, useHotkeys } from '@mantine/hooks';
import {
  ArrowLeftRight,
  Award,
  Briefcase,
  Calendar,
  CalendarClock,
  CheckSquare,
  DollarSign,
  FileText,
  FolderOpen,
  History,
  Laptop,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Receipt,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  UserCheck,
  UserCircle,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { portalApi } from '@/api/portal.api';
import { AiAssistantDrawer } from '@/components/shared/AiAssistantDrawer';
import { useAuth } from '@/context/AuthContext';
import {
  ADMIN_NAV_GROUPS,
  EMPLOYEE_NAV_GROUPS,
  filterNavGroups,
  NavIconKey,
} from './navigation';

interface AppShellLayoutProps {
  portal: 'admin' | 'employee';
}

const ICONS: Record<NavIconKey, ReactNode> = {
  dashboard: <LayoutDashboard size={16} />,
  employees: <Users size={16} />,
  onboard: <UserPlus size={16} />,
  attendance: <CalendarClock size={16} />,
  leave: <CheckSquare size={16} />,
  holidays: <Calendar size={16} />,
  feedback: <MessageSquare size={16} />,
  documents: <FolderOpen size={16} />,
  payroll: <DollarSign size={16} />,
  runs: <Receipt size={16} />,
  settings: <Settings size={16} />,
  expenses: <Receipt size={16} />,
  assets: <Laptop size={16} />,
  letters: <FileText size={16} />,
  hiring: <Briefcase size={16} />,
  goals: <Target size={16} />,
  reviews: <Award size={16} />,
  exits: <UserMinus size={16} />,
  audit: <History size={16} />,
  profile: <UserCircle size={16} />,
  team: <Users size={16} />,
  refer: <UserCheck size={16} />,
  peer: <Sparkles size={16} />,
};

export function AppShellLayout({ portal }: AppShellLayoutProps) {
  const [opened, { toggle, close }] = useDisclosure();
  const [searchOpened, searchModal] = useDisclosure(false);
  const [aiOpened, aiDrawer] = useDisclosure(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout, canAccessAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();

  const { data: liveSearch } = useQuery({
    queryKey: ['portal-global-search', searchQuery],
    queryFn: () => portalApi.globalSearch(searchQuery.trim()),
    enabled: searchOpened && searchQuery.trim().length >= 2,
  });

  useHotkeys([['mod+K', () => searchModal.open()]]);

  const navGroups = useMemo(() => {
    if (!user) return [];
    const raw = portal === 'admin' ? ADMIN_NAV_GROUPS : EMPLOYEE_NAV_GROUPS;
    return filterNavGroups(raw, user);
  }, [portal, user]);

  const flatNavItems = useMemo(
    () => navGroups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.group }))),
    [navGroups],
  );

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return flatNavItems;
    return flatNavItems.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q),
    );
  }, [flatNavItems, searchQuery]);

  if (!user) return null;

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
      header={{ height: 62 }}
      navbar={{ width: 256, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="lg"
      styles={{
        main: {
          backgroundColor:
            colorScheme === 'dark' ? 'var(--mantine-color-dark-8)' : '#f8fafc',
          minHeight: '100vh',
        },
        navbar: {
          backgroundColor:
            colorScheme === 'dark' ? 'var(--mantine-color-dark-7)' : '#ffffff',
        },
        header: {
          backgroundColor:
            colorScheme === 'dark' ? 'var(--mantine-color-dark-7)' : '#ffffff',
        },
      }}
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Group gap={8}>
              <ThemeIcon size={30} radius="md" variant="gradient" gradient={{ from: 'indigo', to: 'violet' }}>
                <Sparkles size={16} />
              </ThemeIcon>
              <Text fw={800} size="lg" style={{ letterSpacing: '-0.02em' }}>
                WorkDoo
              </Text>
              <Badge
                variant="light"
                color={portal === 'admin' ? 'brand' : 'teal'}
                size="sm"
                fw={600}
              >
                {portal === 'admin' ? 'Admin Console' : 'Employee Portal'}
              </Badge>
            </Group>
          </Group>

          <Group gap="xs">
            <Button
              variant="light"
              color="indigo"
              size="xs"
              leftSection={<Sparkles size={14} />}
              onClick={aiDrawer.open}
            >
              AI Copilot
            </Button>

            <Button
              variant="default"
              size="xs"
              leftSection={<Search size={14} />}
              rightSection={<Kbd size="xs">Ctrl+K</Kbd>}
              onClick={searchModal.open}
              visibleFrom="xs"
              styles={{
                root: {
                  fontWeight: 400,
                  color: 'var(--mantine-color-dimmed)',
                },
              }}
            >
              Search pages & people...
            </Button>

            <ActionIcon
              variant="default"
              size="lg"
              aria-label="Toggle color scheme"
              onClick={() => toggleColorScheme()}
            >
              {colorScheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </ActionIcon>

            <Menu shadow="md" width={240} position="bottom-end">
              <Menu.Target>
                <UnstyledButton>
                  <Group gap={8} px={6} py={4} style={{ borderRadius: 8 }}>
                    <Avatar radius="xl" size={32} color="brand">
                      {initials}
                    </Avatar>
                    <Box visibleFrom="md">
                      <Text size="xs" fw={600} lh={1.2}>
                        {user.fullName}
                      </Text>
                      <Text size="11px" c="dimmed" lh={1.2}>
                        {user.loginRole}
                      </Text>
                    </Box>
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>
                  {user.fullName} ({user.employeeCode || user.loginRole})
                </Menu.Label>
                {canAccessAdmin && user.hasEmployeeProfile && portal === 'admin' && (
                  <Menu.Item
                    leftSection={<ArrowLeftRight size={14} />}
                    onClick={() => navigate('/hr/employee')}
                  >
                    Switch to My Portal
                  </Menu.Item>
                )}
                {canAccessAdmin && portal === 'employee' && (
                  <Menu.Item
                    leftSection={<ArrowLeftRight size={14} />}
                    onClick={() => navigate('/hr/admin')}
                  >
                    Switch to Admin Console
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

      <AppShell.Navbar p="sm">
        <AppShell.Section grow component={ScrollArea} scrollbarSize={6}>
          {navGroups.map((group) => (
            <Box key={group.group} mb={14}>
              <Text
                size="11px"
                fw={700}
                c="dimmed"
                tt="uppercase"
                px="sm"
                mb={4}
                style={{ letterSpacing: '0.06em' }}
              >
                {group.group}
              </Text>
              <Stack gap={2}>
                {group.items.map((item) => {
                  const active =
                    item.path === '/hr/admin' || item.path === '/hr/employee'
                      ? location.pathname === item.path
                      : location.pathname.startsWith(item.path);

                  return (
                    <NavLink
                      key={item.path}
                      label={
                        portal === 'admin' &&
                        user.loginRole === 'FINANCE' &&
                        item.path === '/hr/admin/performance/reviews'
                          ? 'Ratings summary'
                          : item.label
                      }
                      leftSection={ICONS[item.icon]}
                      active={active}
                      variant="light"
                      style={{ borderRadius: 8, fontWeight: active ? 600 : 500 }}
                      onClick={() => {
                        navigate(item.path);
                        close();
                      }}
                    />
                  );
                })}
              </Stack>
            </Box>
          ))}
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <Box maw={1400} mx="auto">
          <Outlet />
        </Box>
      </AppShell.Main>

      <Modal
        opened={searchOpened}
        onClose={() => {
          searchModal.close();
          setSearchQuery('');
        }}
        title="Quick Jump"
        size="md"
      >
        <Stack gap="sm">
          <TextInput
            placeholder="Search pages and modules..."
            leftSection={<Search size={15} />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.currentTarget.value)}
            autoFocus
          />
          <Divider />
          <ScrollArea h={300}>
            <Stack gap={4}>
              {filteredSearchItems.map((item) => (
                <NavLink
                  key={item.path}
                  label={item.label}
                  description={item.group}
                  leftSection={ICONS[item.icon]}
                  style={{ borderRadius: 8 }}
                  onClick={() => {
                    navigate(item.path);
                    searchModal.close();
                    setSearchQuery('');
                  }}
                />
              ))}
              {liveSearch && liveSearch.employees.length > 0 && (
                <>
                  <Divider label="Matching Employees" labelPosition="left" my="xs" />
                  {liveSearch.employees.map((e) => (
                    <NavLink
                      key={e._id}
                      label={`${e.fullName} (${e.employeeCode})`}
                      description={`${e.designation} · ${e.department}`}
                      leftSection={<Users size={15} />}
                      onClick={() => {
                        navigate(portal === 'admin' ? '/hr/admin/employees' : '/hr/employee/team');
                        searchModal.close();
                        setSearchQuery('');
                      }}
                    />
                  ))}
                </>
              )}
              {liveSearch && liveSearch.documents.length > 0 && (
                <>
                  <Divider label="Policies & Documents" labelPosition="left" my="xs" />
                  {liveSearch.documents.map((d) => (
                    <NavLink
                      key={d._id}
                      label={d.title}
                      description={d.category}
                      leftSection={<FolderOpen size={15} />}
                      onClick={() => {
                        navigate(portal === 'admin' ? '/hr/admin/documents' : '/hr/employee/documents');
                        searchModal.close();
                        setSearchQuery('');
                      }}
                    />
                  ))}
                </>
              )}
            </Stack>
          </ScrollArea>
        </Stack>
      </Modal>

      <AiAssistantDrawer opened={aiOpened} onClose={aiDrawer.close} />
    </AppShell>
  );
}
