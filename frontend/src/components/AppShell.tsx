import { CalendarDays, FileText, LayoutDashboard, LogOut, Menu, Settings, Users, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import type { AuthenticatedUser } from '../types';
import { MethodMark } from './MethodMark';

interface AppShellProps {
  user: AuthenticatedUser;
  onLogout: () => void;
  children: ReactNode;
}

const navigation: Array<{ label: string; to: string; icon: typeof LayoutDashboard; disabled?: boolean; end?: boolean }> = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Weekly attendance', to: '/attendance', icon: CalendarDays },
  { label: 'Staff', to: '/staff', icon: Users },
  { label: 'Reports', to: '/reports', icon: FileText },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export function AppShell({ user, onLogout, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      {menuOpen && <button className="app-shell__backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar${menuOpen ? ' sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <MethodMark inverse compact />
          <button className="sidebar__close" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
            <X size={21} />
          </button>
        </div>
        <nav className="sidebar__nav" aria-label="Main navigation">
          <p>WORKSPACE</p>
          {navigation.map(({ label, to, icon: Icon, disabled, end }) =>
            disabled ? (
              <span className="sidebar__link sidebar__link--disabled" key={to} aria-disabled="true">
                <Icon size={18} /> <span>{label}</span><small>SOON</small>
              </span>
            ) : (
              <NavLink
                className={({ isActive }) => `sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
                to={to}
                {...(end ? { end: true } : {})}
                key={to}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} /> <span>{label}</span>
              </NavLink>
            ),
          )}
        </nav>
        <div className="sidebar__account">
          <div className="sidebar__avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</div>
          <div><strong>{user.name}</strong><span>{user.role === 'ADMIN' ? 'Administrator' : 'Manager'}</span></div>
          <button type="button" onClick={onLogout} aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>
      <div className="app-shell__main">
        <header className="mobile-header">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
          <MethodMark compact />
          <div className="mobile-header__avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</div>
        </header>
        {children}
      </div>
    </div>
  );
}
