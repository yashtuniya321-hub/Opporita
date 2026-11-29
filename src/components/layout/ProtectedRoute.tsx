import React from 'react';
import { Navigate } from 'react-router-dom';
import type { AppRole } from '@/types/domain';

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}) {
  // Public access to admin or institution functionality is removed
  if (allowedRoles && (allowedRoles.includes('admin') || allowedRoles.includes('institution'))) {
    return <Navigate to="/dashboard" replace />;
  }

  // All student & discovery features are publicly open without registration
  return <>{children}</>;
}
