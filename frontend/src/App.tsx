import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { MethodMark } from './components/MethodMark';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { StaffPage } from './features/staff/StaffPage';
import { WeeklyAttendancePage } from './features/attendance/WeeklyAttendancePage';
import { AttendanceReviewPage } from './features/attendance/AttendanceReviewPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { authApi } from './lib/api';
import type { AuthenticatedUser } from './types';

export default function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((response) => {
        if (active) setUser(response.user);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUnauthenticated = () => setUser(null);
    window.addEventListener('method:unauthenticated', handleUnauthenticated);
    return () => window.removeEventListener('method:unauthenticated', handleUnauthenticated);
  }, []);

  if (isCheckingSession) {
    return (
      <main className="app-loading" aria-live="polite">
        <MethodMark compact />
        <span className="app-loading__line" />
        <p>Checking secure access…</p>
      </main>
    );
  }

  if (!user) return <LoginPage onAuthenticated={setUser} />;

  async function logout() {
    try { await authApi.logout(); } finally { setUser(null); }
  }

  return (
    <AppShell user={user} onLogout={() => void logout()}>
      <Routes>
        <Route path="/" element={<DashboardPage user={user} />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route path="/attendance" element={<WeeklyAttendancePage />} />
        <Route path="/attendance/:weekEnding/review" element={<AttendanceReviewPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
