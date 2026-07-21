import { ArrowRight, CalendarDays, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AuthenticatedUser } from '../../types';

export function DashboardPage({ user }: { user: AuthenticatedUser }) {
  return (
    <main className="page page--dashboard">
      <header className="page-heading dashboard-heading">
        <div><p className="eyebrow">METHOD STAFF ATTENDANCE</p><h1>Good to see you, {user.name.split(' ')[0]}.</h1></div>
        <p>Everything that needs your attention will live here.</p>
      </header>
      <section className="dashboard-grid">
        <article className="dashboard-feature">
          <div className="dashboard-feature__top"><span>THIS WEEK</span><CalendarDays size={22} /></div>
          <div><p className="dashboard-feature__date">Sunday — Saturday</p><h2>Weekly attendance</h2><p>The weekly register will be connected after the staff list is ready.</p></div>
          <span className="dashboard-feature__status">COMING NEXT</span>
        </article>
        <Link className="dashboard-action" to="/staff">
          <span className="dashboard-action__icon"><Users size={21} /></span>
          <div><small>TEAM SETUP</small><h2>Manage staff</h2><p>Add the team before creating attendance weeks.</p></div>
          <ArrowRight size={20} />
        </Link>
      </section>
    </main>
  );
}

