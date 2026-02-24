import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import type { Portal } from '../types';

interface PortalGuardProps {
  allowedPortals: Portal[];
  children: React.ReactNode;
  redirectTo?: string;
}

export function PortalGuard({ allowedPortals, children, redirectTo = '/login' }: PortalGuardProps) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} replace />;
  }
  if (!allowedPortals.includes(user.portal)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <>{children}</>;
}

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
