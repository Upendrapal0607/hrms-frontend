import { Center, Loader } from '@mantine/core';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { UnauthorizedPage } from '@/pages/misc/UnauthorizedPage';
import { LoginRole } from '@/types/auth';

interface ProtectedRouteProps {
  allowedRoles?: LoginRole[];
  requireManager?: boolean;
  requireHiringManager?: boolean;
  requireEmployeeProfile?: boolean;
  children?: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  requireManager,
  requireHiringManager,
  requireEmployeeProfile,
  children,
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <Center h="100vh">
        <Loader size="md" />
      </Center>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.loginRole)) {
    return <UnauthorizedPage reason={`Role ${user.loginRole} cannot access ${location.pathname}.`} />;
  }

  if (requireManager && !user.isManager) {
    return <UnauthorizedPage reason="Manager access is required for this section." />;
  }

  if (requireHiringManager && !user.isHiringManager) {
    return <UnauthorizedPage reason="Hiring manager or interviewer access is required." />;
  }

  if (requireEmployeeProfile && !user.hasEmployeeProfile) {
    return <UnauthorizedPage reason="This account has no employee self-service profile." />;
  }

  return children ? <>{children}</> : <Outlet />;
}
