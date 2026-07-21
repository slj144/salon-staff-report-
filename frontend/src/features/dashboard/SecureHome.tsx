import { ArrowRight, CalendarDays, LogOut } from 'lucide-react';
import { MethodMark } from '../../components/MethodMark';
import { authApi } from '../../lib/api';
import type { AuthenticatedUser } from '../../types';

interface SecureHomeProps {
  user: AuthenticatedUser;
  onLogout: () => void;
}

export function SecureHome({ user, onLogout }: SecureHomeProps) {
  async function logout() {
    try {
      await authApi.logout();
    } finally {
      onLogout();
    }
  }

  return (
    <main className="secure-home">
      <header className="secure-home__header">
        <MethodMark compact />
        <button type="button" className="text-button" onClick={logout}>
          <LogOut size={17} /> Sign out
        </button>
      </header>
      <section className="secure-home__content">
        <p className="eyebrow">SECURE SESSION ACTIVE</p>
        <h1>Good to see you, {user.name.split(' ')[0]}.</h1>
        <p>The login foundation is working. Weekly attendance will be the next module connected here.</p>
        <div className="next-module-card">
          <span><CalendarDays size={22} /></span>
          <div>
            <small>NEXT MODULE</small>
            <h2>Weekly attendance</h2>
          </div>
          <ArrowRight size={20} />
        </div>
      </section>
    </main>
  );
}

