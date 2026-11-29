import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/contexts/AppContext';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { OpportunitiesPage } from '@/pages/OpportunitiesPage';
import { OpportunityDetailPage } from '@/pages/OpportunityDetailPage';
import { ReverseEnginePage } from '@/pages/ReverseEnginePage';
import { ScannerPage } from '@/pages/ScannerPage';
import { RoadmapsPage } from '@/pages/RoadmapsPage';
import { ApplicationsPage } from '@/pages/ApplicationsPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { ResumePage } from '@/pages/ResumePage';
import { MentorshipPage } from '@/pages/MentorshipPage';
import { ImpactPage } from '@/pages/ImpactPage';
import { InstitutionPage } from '@/pages/InstitutionPage';
import { AdminPage } from '@/pages/AdminPage';
import { SettingsPage } from '@/pages/SettingsPage';

function WorkspaceRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: Array<'student' | 'mentor' | 'institution' | 'admin'>;
}) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          <Route
            path="/onboarding"
            element={
              <WorkspaceRoute>
                <OnboardingPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <WorkspaceRoute>
                <DashboardPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/opportunities"
            element={
              <WorkspaceRoute>
                <OpportunitiesPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/opportunities/:id"
            element={
              <WorkspaceRoute>
                <OpportunityDetailPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/reverse-engine"
            element={
              <WorkspaceRoute>
                <ReverseEnginePage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/scanner"
            element={
              <WorkspaceRoute>
                <ScannerPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/roadmaps"
            element={
              <WorkspaceRoute>
                <RoadmapsPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/applications"
            element={
              <WorkspaceRoute>
                <ApplicationsPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/assistant"
            element={
              <WorkspaceRoute>
                <AssistantPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/resume"
            element={
              <WorkspaceRoute>
                <ResumePage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/mentorship"
            element={
              <WorkspaceRoute>
                <MentorshipPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/impact"
            element={
              <WorkspaceRoute>
                <ImpactPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/institution"
            element={
              <WorkspaceRoute allowedRoles={['institution', 'admin']}>
                <InstitutionPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <WorkspaceRoute allowedRoles={['admin']}>
                <AdminPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <WorkspaceRoute>
                <SettingsPage />
              </WorkspaceRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
