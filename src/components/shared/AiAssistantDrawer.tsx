import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Drawer,
  Group,
  PasswordInput,
  ScrollArea,
  Select,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Send, Settings2, Sparkles } from 'lucide-react';
import { AiConfigDto, aiApi } from '@/api/ai.api';
import { useAuth } from '@/context/AuthContext';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
  citations?: string[];
}

export function AiAssistantDrawer({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const isOwnerOrSysAdmin = user ? ['SYSTEM_ADMIN', 'OWNER'].includes(user.loginRole) : false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<string | null>('chat');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Hi! Ask me about company policies, your leave balances, upcoming holidays, or HR summaries.',
    },
  ]);

  const { data: cfg } = useQuery({
    queryKey: ['ai-config'],
    queryFn: aiApi.getConfig,
    enabled: opened && isOwnerOrSysAdmin,
  });

  const [enabled, setEnabled] = useState(true);
  const [provider, setProvider] = useState<AiConfigDto['provider']>('BUILTIN_RULE_ENGINE');
  const [modelName, setModelName] = useState('workdoo-grounded-v1');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    if (!cfg) return;
    setEnabled(cfg.enabled);
    setProvider(cfg.provider);
    setModelName(cfg.modelName);
    setBaseUrl(cfg.baseUrl || '');
  }, [cfg]);

  const askMutation = useMutation({
    mutationFn: (q: string) => aiApi.askAssistant(q),
    onSuccess: (res) => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, provider: res.providerUsed, citations: res.citations },
      ]);
    },
    onError: (err: Error) => {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: () =>
      aiApi.updateConfig({
        enabled,
        provider,
        modelName,
        baseUrl: baseUrl.trim() || null,
        apiKey: apiKey.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-config'] });
      notifications.show({ title: 'AI Provider updated', message: 'BYOK configuration encrypted & saved.', color: 'teal' });
      setApiKey('');
      setTab('chat');
    },
    onError: (err: Error) => notifications.show({ title: 'Save failed', message: err.message, color: 'red' }),
  });

  const handleSend = () => {
    const clean = prompt.trim();
    if (!clean) return;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setPrompt('');
    askMutation.mutate(clean);
  };

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="md"
      title={
        <Group gap="xs">
          <Sparkles size={18} color="var(--mantine-color-indigo-6)" />
          <Text fw={700}>WorkDoo AI Copilot</Text>
        </Group>
      }
    >
      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="chat" leftSection={<Bot size={14} />}>
            HR Assistant
          </Tabs.Tab>
          {isOwnerOrSysAdmin && (
            <Tabs.Tab value="config" leftSection={<Settings2 size={14} />}>
              Provider & BYOK
            </Tabs.Tab>
          )}
        </Tabs.List>

        <Tabs.Panel value="chat">
          <Stack gap="sm" h="calc(100vh - 150px)">
            <Group gap={6}>
              {['What is my leave balance?', 'Upcoming holidays', 'Summarize expense policy'].map((q) => (
                <Button
                  key={q}
                  size="compact-xs"
                  variant="light"
                  onClick={() => {
                    setMessages((p) => [...p, { role: 'user', text: q }]);
                    askMutation.mutate(q);
                  }}
                >
                  {q}
                </Button>
              ))}
            </Group>

            <ScrollArea style={{ flex: 1 }} pr="xs">
              <Stack gap="sm">
                {messages.map((m, idx) => (
                  <Card
                    key={idx}
                    withBorder
                    radius="md"
                    p="sm"
                    bg={m.role === 'user' ? 'var(--mantine-color-indigo-light)' : undefined}
                  >
                    <Group justify="space-between" mb={4}>
                      <Text size="xs" fw={700}>
                        {m.role === 'user' ? 'You' : 'WorkDoo AI'}
                      </Text>
                      {m.provider && (
                        <Badge size="xs" variant="outline">
                          {m.provider}
                        </Badge>
                      )}
                    </Group>
                    <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                      {m.text}
                    </Text>
                    {m.citations && m.citations.length > 0 && (
                      <Text size="xs" c="dimmed" mt={6}>
                        Grounded in: {m.citations.join(', ')}
                      </Text>
                    )}
                  </Card>
                ))}
              </Stack>
            </ScrollArea>

            <Group gap="xs">
              <TextInput
                style={{ flex: 1 }}
                placeholder="Ask a question..."
                value={prompt}
                onChange={(e) => setPrompt(e.currentTarget.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              />
              <Button loading={askMutation.isPending} onClick={handleSend} leftSection={<Send size={14} />}>
                Ask
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>

        {isOwnerOrSysAdmin && (
          <Tabs.Panel value="config">
            <Stack gap="md">
              <Switch label="Enable AI features" checked={enabled} onChange={(e) => setEnabled(e.currentTarget.checked)} />
              <Select
                label="AI Provider (BYOK)"
                value={provider}
                onChange={(v) => setProvider((v as AiConfigDto['provider']) || 'BUILTIN_RULE_ENGINE')}
                data={[
                  { value: 'BUILTIN_RULE_ENGINE', label: 'Built-in Grounded HR Engine (Zero External API)' },
                  { value: 'OPENAI', label: 'OpenAI (GPT-4o / Custom Base URL)' },
                  { value: 'ANTHROPIC', label: 'Anthropic Claude' },
                  { value: 'GEMINI', label: 'Google Gemini' },
                  { value: 'OLLAMA', label: 'Self-Hosted Ollama' },
                ]}
              />
              <TextInput label="Model Name" value={modelName} onChange={(e) => setModelName(e.currentTarget.value)} />
              {(provider === 'OPENAI' || provider === 'OLLAMA') && (
                <TextInput
                  label="Base URL (optional / Ollama host)"
                  placeholder={provider === 'OLLAMA' ? 'http://localhost:11434' : 'https://api.openai.com/v1'}
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.currentTarget.value)}
                />
              )}
              {provider !== 'BUILTIN_RULE_ENGINE' && provider !== 'OLLAMA' && (
                <PasswordInput
                  label={cfg?.hasApiKey ? 'API Key (encrypted on server — enter to rotate)' : 'API Key'}
                  placeholder="sk-..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.currentTarget.value)}
                />
              )}
              <Button loading={saveConfigMutation.isPending} onClick={() => saveConfigMutation.mutate()}>
                Save Provider Config
              </Button>
            </Stack>
          </Tabs.Panel>
        )}
      </Tabs>
    </Drawer>
  );
}
