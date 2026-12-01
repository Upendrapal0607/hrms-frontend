import {
  Alert,
  Anchor,
  Button,
  Card,
  Center,
  Container,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { AxiosError } from 'axios';
import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ApiErrorEnvelope } from '@/types/auth';

export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={user.defaultRoute} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim() || !password) {
      setError('Enter your employee ID or email, and your password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedIn = await login(identifier.trim(), password);
      navigate(signedIn.defaultRoute, { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorEnvelope>;
      setError(
        axiosErr.response?.data?.message ||
          'Unable to sign in. Check your credentials and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Center mih="100vh" bg="var(--mantine-color-body)">
      <Container size={420} w="100%" px="md">
        <Card withBorder shadow="sm" p={30} radius="md">
          <Stack gap="md">
            <div>
              <Title order={2}>Sign in to WorkDoo</Title>
              <Text c="dimmed" size="sm" mt={4}>
                Use your employee ID or email.
              </Text>
            </div>

            {error && (
              <Alert color="red" variant="light" role="alert">
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <Stack gap="sm">
                <TextInput
                  label="Employee ID or email"
                  placeholder="admin@workdoo.com or EMP001"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.currentTarget.value)}
                  autoFocus
                />
                <PasswordInput
                  label="Password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.currentTarget.value)}
                />
                <Button type="submit" fullWidth mt="xs" loading={submitting}>
                  Sign in
                </Button>
              </Stack>
            </form>

            <Anchor
              component="button"
              type="button"
              size="sm"
              ta="left"
              onClick={() => setShowForgotHint((prev) => !prev)}
            >
              Forgot password?
            </Anchor>

            {showForgotHint && (
              <Text size="xs" c="dimmed">
                Ask your HR admin to reset your password.
              </Text>
            )}
          </Stack>
        </Card>
      </Container>
    </Center>
  );
}
