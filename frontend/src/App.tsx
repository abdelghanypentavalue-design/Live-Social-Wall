import { Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { LiveWallPage } from '@/pages/LiveWallPage';
import { SubmitPage } from '@/pages/SubmitPage';
import { ArchivePage } from '@/pages/ArchivePage';
import { DashboardOverview } from '@/pages/dashboard/OverviewPage';
import { EventsPage } from '@/pages/dashboard/EventsPage';
import { EventManagePage, ApprovalQueuePage, QRCodePage } from '@/pages/dashboard/EventManagePage';
import { ClientsPage } from '@/pages/dashboard/ClientsPage';
import { AnalyticsPage } from '@/pages/dashboard/AnalyticsPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { useAuthStore } from '@/stores/auth.store';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const authenticated = useAuthStore((s) => s.isAuthenticated());
  if (!authenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/event/:slug" element={<LiveWallPage />} />
      <Route path="/submit/:slug" element={<SubmitPage />} />
      <Route path="/archive/:slug" element={<ArchivePage />} />

      <Route path="/dashboard" element={<ProtectedRoute><DashboardOverview /></ProtectedRoute>} />
      <Route path="/dashboard/clients" element={<ProtectedRoute><ClientsPage /></ProtectedRoute>} />
      <Route path="/dashboard/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
      <Route path="/dashboard/events/:eventId" element={<ProtectedRoute><EventManagePage /></ProtectedRoute>} />
      <Route path="/dashboard/events/:eventId/queue" element={<ProtectedRoute><ApprovalQueuePage /></ProtectedRoute>} />
      <Route path="/dashboard/events/:eventId/qr" element={<ProtectedRoute><QRCodePage /></ProtectedRoute>} />
      <Route path="/dashboard/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
      <Route path="/dashboard/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
