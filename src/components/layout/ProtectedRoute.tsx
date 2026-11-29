import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { canAccessWorkspaceOrGrantGuest } from '@/lib/localAuth';
import type { AppRole } from '@/types/domain';

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}) {
  const { authUser } = useApp();
  const location = useLocation();

  // Public access to admin or institution functionality is removed
  if (allowedRoles && (allowedRoles.includes('admin') || allowedRoles.includes('institution'))) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!authUser && !canAccessWorkspaceOrGrantGuest()) {
    const requestedPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/auth?mode=login&redirect=${encodeURIComponent(requestedPath)}`} replace />;
  }

  return <>{children}</>;
}
