import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CalendarDays, Check, ChevronLeft, ChevronRight, LockKeyhole, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useConfirmDialog } from '../../components/ConfirmDialog';
import { ApiError, attendanceApi } from '../../lib/api';
import type { AttendanceDay, AttendanceStatus, AttendanceWeek, PaymentType, WeeklyStaffRecord } from '../../types';
import { formatWeekRange, shiftWeek, weekEndingForDate } from './attendance-date';
import { WeeklyComment } from './WeeklyComment';

type StaffFilter = PaymentType | 'all' | 'missing';
const dayFormatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });

function formatDay(date: string) {
  const [weekday, value] = dayFormatter.format(new Date(`${date}T00:00:00Z`)).split(', ');
  return { weekday, value };
}

function AttendanceSelect({ day, statuses, disabled, onChange }: { day: AttendanceDay; statuses: AttendanceStatus[]; disabled: boolean; onChange: (statusCode: string | null) => void }) {
  return (
    <select className={`attendance-select${day.statusCode ? ' attendance-select--filled' : ''}`} value={day.statusCode ?? ''} disabled={disabled} aria-label={`Attendance for ${day.date}`} onChange={(event) => onChange(event.target.value || null)}>
      <option value="">—</option>
      {statuses.map((status) => <option value={status.code} key={status.code}>{status.code} · {status.label}</option>)}
    </select>
  );
}

function FillWeekSelect({ record, statuses, disabled, onFill }: { record: WeeklyStaffRecord; statuses: AttendanceStatus[]; disabled: boolean; onFill: (record: WeeklyStaffRecord, statusCode: string) => void }) {
  return (
    <select className="attendance-select attendance-fill-select" value="" disabled={disabled} aria-label={`Fill whole week for ${record.fullName}`} onChange={(event) => { const code = event.target.value; if (code) onFill(record, code); }}>
      <option value="">Fill week…</option>
      {statuses.map((status) => <option value={status.code} key={status.code}>{status.code} · {status.label}</option>)}
    </select>
  );
}

function MobileStaffCard({ record, statuses, disabled, onEntry, onComment, onFill }: { record: WeeklyStaffRecord; statuses: AttendanceStatus[]; disabled: boolean; onEntry: (record: WeeklyStaffRecord, day: AttendanceDay, statusCode: string | null) => void; onComment: (record: WeeklyStaffRecord, comment: string) => void; onFill: (record: WeeklyStaffRecord, statusCode: string) => void }) {
  return (
    <article className="attendance-card">
      <header><div className="attendance-avatar">{record.fullName.charAt(0)}</div><div><h2>{record.fullName}</h2><p>{record.roleTitle} · {record.paymentType === 'PAYE' ? 'PAYE' : 'Self-employed'}</p></div><span className="worked-total">{record.totals.worked}<small>worked</small></span></header>
      {!disabled && <div className="attendance-card__fill"><FillWeekSelect record={record} statuses={statuses} disabled={disabled} onFill={onFill} /></div>}
      <div className="attendance-card__days">
        {record.days.map((day) => { const formatted = formatDay(day.date); return <label key={day.id}><span><strong>{formatted.weekday}</strong><small>{formatted.value}</small></span><AttendanceSelect day={day} statuses={statuses} disabled={disabled} onChange={(code) => onEntry(record, day, code)} /></label>; })}
      </div>
      <div className="attendance-card__totals"><span>Worked <strong>{record.totals.worked}</strong></span><span>Holiday <strong>{record.totals.holiday}</strong></span><span>Sick <strong>{record.totals.sick}</strong></span></div>
      <WeeklyComment value={record.weeklyComment} disabled={disabled} onSave={(comment) => onComment(record, comment)} />
    </article>
  );
}

export function WeeklyAttendancePage() {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirmDialog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [weekEnding, setWeekEndingState] = useState(() => weekEndingForDate(searchParams.get('week') ?? new Date()));
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StaffFilter>('all');
  const weekKey = ['attendance-week', weekEnding] as const;
  const weekQuery = useQuery({ queryKey: weekKey, queryFn: () => attendanceApi.ensureWeek(weekEnding) });
  const statusQuery = useQuery({ queryKey: ['attendance-statuses'], queryFn: attendanceApi.statuses, staleTime: 60 * 60 * 1_000 });

  const entryMutation = useMutation({
    mutationFn: ({ week, record, day, statusCode }: { week: AttendanceWeek; record: WeeklyStaffRecord; day: AttendanceDay; statusCode: string | null }) => attendanceApi.updateEntry(week.id, { weeklyStaffId: record.id, date: day.date, statusCode, comment: day.comment, lateMinutes: day.lateMinutes }),
    onSuccess: ({ week }) => queryClient.setQueryData(weekKey, { week, created: false }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: weekKey }),
  });
  const commentMutation = useMutation({
    mutationFn: ({ week, record, comment }: { week: AttendanceWeek; record: WeeklyStaffRecord; comment: string }) => attendanceApi.updateWeeklyComment(week.id, record.id, comment),
    onSuccess: ({ week }) => queryClient.setQueryData(weekKey, { week, created: false }),
  });
  const fillWeekMutation = useMutation({
    mutationFn: async ({ week, record, statusCode }: { week: AttendanceWeek; record: WeeklyStaffRecord; statusCode: string }) => {
      let latestWeek = week;
      for (const day of record.days) {
        const response = await attendanceApi.updateEntry(latestWeek.id, { weeklyStaffId: record.id, date: day.date, statusCode, comment: day.comment, lateMinutes: day.lateMinutes });
        latestWeek = response.week;
      }
      return { week: latestWeek };
    },
    onSuccess: ({ week }) => queryClient.setQueryData(weekKey, { week, created: false }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: weekKey }),
  });

  const week = weekQuery.data?.week;
  const statuses = statusQuery.data?.statuses ?? [];
  const visibleStaff = useMemo(() => (week?.staff ?? []).filter((record) => {
    const matchesSearch = !search.trim() || `${record.fullName} ${record.roleTitle}`.toLowerCase().includes(search.trim().toLowerCase());
    const matchesFilter = filter === 'all' || (filter === 'missing' ? record.days.some((day) => !day.statusCode) : record.paymentType === filter);
    return matchesSearch && matchesFilter;
  }), [week, search, filter]);
  const percentage = week && week.progress.total ? Math.round((week.progress.completed / week.progress.total) * 100) : 0;
  const isSaving = entryMutation.isPending || commentMutation.isPending || fillWeekMutation.isPending;
  const mutationError = entryMutation.error ?? commentMutation.error ?? fillWeekMutation.error;

  function setWeekEnding(value: string) {
    setWeekEndingState(value);
    setSearchParams({ week: value }, { replace: true });
  }

  function updateEntry(record: WeeklyStaffRecord, day: AttendanceDay, statusCode: string | null) {
    if (!week) return;
    queryClient.setQueryData<{ week: AttendanceWeek; created: boolean }>(weekKey, (current) => {
      if (!current) return current;
      return { ...current, week: { ...current.week, staff: current.week.staff.map((staffRecord) => staffRecord.id === record.id ? { ...staffRecord, days: staffRecord.days.map((entry) => entry.id === day.id ? { ...entry, statusCode } : entry) } : staffRecord) } };
    });
    entryMutation.mutate({ week, record, day, statusCode });
  }

  async function fillWeek(record: WeeklyStaffRecord, statusCode: string) {
    if (!week) return;
    const overwritesExisting = record.days.some((day) => day.statusCode && day.statusCode !== statusCode);
    if (overwritesExisting) {
      const confirmed = await confirm({
        title: 'Replace this week’s entries?',
        message: `This replaces all 7 days for ${record.fullName} this week, including entries already filled in.`,
        confirmLabel: 'Replace week',
        tone: 'danger',
      });
      if (!confirmed) return;
    }
    fillWeekMutation.mutate({ week, record, statusCode });
  }

  return (
    <main className="page attendance-page">
      <header className="attendance-heading">
        <div><p className="eyebrow">WEEKLY REGISTER</p><h1>Attendance</h1><p>{week ? formatWeekRange(week.weekStart, week.weekEnding) : 'Loading week…'}</p></div>
        <div className="attendance-heading__actions">{week && <Link className="review-week-link" to={`/attendance/${week.weekEnding}/review`}>Review week <ChevronRight size={17} /></Link>}<div className="week-navigation"><button type="button" onClick={() => setWeekEnding(shiftWeek(weekEnding, -1))} aria-label="Previous week"><ChevronLeft size={19} /></button><label><CalendarDays size={17} /><span className="sr-only">Choose week</span><input type="date" value={weekEnding} onChange={(event) => setWeekEnding(weekEndingForDate(event.target.value))} /></label><button type="button" onClick={() => setWeekEnding(shiftWeek(weekEnding, 1))} aria-label="Next week"><ChevronRight size={19} /></button></div></div>
      </header>

      {week && <section className="attendance-progress"><div><span>{percentage}% complete</span><small>{week.progress.completed} of {week.progress.total} entries</small></div><div className="progress-track"><i style={{ width: `${percentage}%` }} /></div><p className={isSaving ? 'save-state save-state--saving' : 'save-state'}>{isSaving ? 'Saving changes…' : <><Check size={14} /> All changes saved</>}</p></section>}
      {mutationError && <div className="attendance-error" role="alert"><AlertCircle size={17} />{mutationError instanceof ApiError ? mutationError.message : 'A change could not be saved. Please try again.'}</div>}

      <section className="attendance-toolbar">
        <label className="search-field"><Search size={18} /><span className="sr-only">Search staff</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search staff" /></label>
        <div className="attendance-filter" role="group" aria-label="Filter staff"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button><button className={filter === 'missing' ? 'active' : ''} onClick={() => setFilter('missing')}>Missing</button><button className={filter === 'PAYE' ? 'active' : ''} onClick={() => setFilter('PAYE')}>PAYE</button><button className={filter === 'SELF_EMPLOYED' ? 'active' : ''} onClick={() => setFilter('SELF_EMPLOYED')}>Self-employed</button></div>
      </section>

      {weekQuery.isLoading || statusQuery.isLoading ? <div className="attendance-loading"><span /><span /><span /></div> : weekQuery.isError || statusQuery.isError ? <div className="staff-empty"><AlertCircle size={31} /><h2>We couldn’t open this week</h2><p>Check the backend connection and try again.</p><button className="secondary-button" onClick={() => { void weekQuery.refetch(); void statusQuery.refetch(); }}>Try again</button></div> : week?.staff.length === 0 ? <div className="staff-empty attendance-empty"><Users size={31} /><h2>Add staff before starting attendance</h2><p>This week is ready, but there are no active staff members in its date range.</p><Link className="primary-button" to="/staff">Go to staff management</Link></div> : (
        <>
          {week?.state !== 'DRAFT' && <div className="attendance-locked"><LockKeyhole size={16} /><span>This week is {week?.state === 'SENT' ? 'sent' : week?.state === 'CLOSED' ? 'closed' : 'ready for review'} and editing is locked.</span><Link to={`/attendance/${week?.weekEnding}/review`}>View review</Link></div>}
          <section className="attendance-desktop" aria-label="Weekly attendance table">
              <div className="attendance-table-wrap"><table className="attendance-table"><thead><tr><th>Staff member</th>{week?.staff[0]?.days.map((day) => { const formatted = formatDay(day.date); return <th key={day.id}><strong>{formatted.weekday}</strong><span>{formatted.value}</span></th>; })}<th>Worked</th><th>Weekly note</th></tr></thead><tbody>{visibleStaff.map((record) => <tr key={record.id}><th><div className="attendance-person"><i>{record.fullName.charAt(0)}</i><span><strong>{record.fullName}</strong><small>{record.roleTitle} · {record.paymentType === 'PAYE' ? 'PAYE' : 'S/E'}</small></span></div>{week?.state === 'DRAFT' && <FillWeekSelect record={record} statuses={statuses} disabled={fillWeekMutation.isPending} onFill={fillWeek} />}</th>{record.days.map((day) => <td key={day.id}><AttendanceSelect day={day} statuses={statuses} disabled={week?.state !== 'DRAFT' || fillWeekMutation.isPending} onChange={(code) => updateEntry(record, day, code)} /></td>)}<td><span className="worked-cell">{record.totals.worked}</span></td><td><WeeklyComment value={record.weeklyComment} disabled={week?.state !== 'DRAFT' || commentMutation.isPending} onSave={(comment) => week && commentMutation.mutate({ week, record, comment })} /></td></tr>)}</tbody></table></div>
          </section>
          <section className="attendance-mobile">{visibleStaff.map((record) => <MobileStaffCard key={record.id} record={record} statuses={statuses} disabled={week?.state !== 'DRAFT' || fillWeekMutation.isPending} onEntry={updateEntry} onComment={(record, comment) => week && commentMutation.mutate({ week, record, comment })} onFill={fillWeek} />)}</section>
          {visibleStaff.length === 0 && <div className="staff-empty"><Search size={30} /><h2>No staff match this view</h2><p>Clear the search or choose another filter.</p></div>}
        </>
      )}

      {statuses.length > 0 && <details className="attendance-legend"><summary>Attendance codes <span>{statuses.length} codes</span></summary><div>{statuses.map((status) => <p key={status.code}><strong>{status.code}</strong><span>{status.label}</span><small>{status.description}</small></p>)}</div></details>}
      {dialog}
    </main>
  );
}
