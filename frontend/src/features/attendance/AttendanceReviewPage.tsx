import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, ChevronRight, Clock3, FileCheck2, FileText, LockKeyhole, RotateCcw, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError, attendanceApi, attendanceReviewApi } from '../../lib/api';
import type { AttendanceDay, AttendanceWeek, ReviewIssue, WeeklyStaffRecord } from '../../types';
import { formatWeekRange } from './attendance-date';
import { ReviewIssueDetails } from './ReviewIssueDetails';

const stateLabel: Record<AttendanceWeek['state'], string> = { DRAFT: 'Draft', READY_FOR_REVIEW: 'Ready for review', CLOSED: 'Closed', SENT: 'Sent' };

function formatDateTime(value: string) { return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }

function findIssueEntry(week: AttendanceWeek, issue: ReviewIssue): { record: WeeklyStaffRecord; day: AttendanceDay } | null {
  const record = week.staff.find((item) => item.id === issue.weeklyStaffId);
  const day = record?.days.find((item) => item.date === issue.date);
  return record && day ? { record, day } : null;
}

export function AttendanceReviewPage() {
  const { weekEnding = '' } = useParams();
  const queryClient = useQueryClient();
  const weekKey = ['attendance-week', weekEnding] as const;
  const [confirmClose, setConfirmClose] = useState(false);
  const [showReopen, setShowReopen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const weekQuery = useQuery({ queryKey: weekKey, queryFn: () => attendanceApi.ensureWeek(weekEnding), enabled: Boolean(weekEnding) });
  const week = weekQuery.data?.week;
  const validationQuery = useQuery({ queryKey: ['attendance-validation', week?.id], queryFn: () => attendanceReviewApi.validate(week!.id), enabled: Boolean(week?.id) });
  const versionsQuery = useQuery({ queryKey: ['attendance-versions', week?.id], queryFn: () => attendanceReviewApi.versions(week!.id), enabled: Boolean(week?.id && week.closureVersion > 0) });

  function acceptWeek(nextWeek: AttendanceWeek) {
    queryClient.setQueryData(weekKey, { week: nextWeek, created: false });
    void queryClient.invalidateQueries({ queryKey: ['attendance-validation', nextWeek.id] });
    void queryClient.invalidateQueries({ queryKey: ['attendance-versions', nextWeek.id] });
  }

  const detailMutation = useMutation({
    mutationFn: ({ record, day, comment, lateMinutes }: { record: WeeklyStaffRecord; day: AttendanceDay; comment: string; lateMinutes: number | null }) => attendanceApi.updateEntry(week!.id, { weeklyStaffId: record.id, date: day.date, statusCode: day.statusCode, comment, lateMinutes }),
    onSuccess: ({ week }) => acceptWeek(week),
  });
  const readyMutation = useMutation({ mutationFn: () => attendanceReviewApi.markReady(week!.id), onSuccess: ({ week }) => acceptWeek(week) });
  const draftMutation = useMutation({ mutationFn: () => attendanceReviewApi.returnToDraft(week!.id), onSuccess: ({ week }) => acceptWeek(week) });
  const closeMutation = useMutation({ mutationFn: () => attendanceReviewApi.close(week!.id), onSuccess: ({ week }) => { acceptWeek(week); setConfirmClose(false); } });
  const reopenMutation = useMutation({ mutationFn: () => attendanceReviewApi.reopen(week!.id, reopenReason), onSuccess: ({ week }) => { acceptWeek(week); setShowReopen(false); setReopenReason(''); } });

  const validation = validationQuery.data?.validation;
  const detailIssues = validation?.issues.filter((issue) => issue.type === 'MISSING_COMMENT' || issue.type === 'MISSING_LATE_DETAILS') ?? [];
  const missingIssues = validation?.issues.filter((issue) => !['MISSING_COMMENT', 'MISSING_LATE_DETAILS'].includes(issue.type)) ?? [];
  const actionError = [detailMutation.error, readyMutation.error, draftMutation.error, closeMutation.error, reopenMutation.error].find(Boolean);
  const totalWorked = week?.staff.reduce((sum, record) => sum + record.totals.worked, 0) ?? 0;
  const totalHoliday = week?.staff.reduce((sum, record) => sum + record.totals.holiday, 0) ?? 0;
  const totalSick = week?.staff.reduce((sum, record) => sum + record.totals.sick, 0) ?? 0;

  if (weekQuery.isLoading || validationQuery.isLoading) return <main className="page review-page"><div className="attendance-loading"><span /><span /><span /></div></main>;
  if (!week || weekQuery.isError) return <main className="page review-page"><div className="staff-empty"><AlertTriangle size={30} /><h2>We couldn’t open this review</h2><Link className="secondary-button" to="/attendance">Back to attendance</Link></div></main>;

  return (
    <main className="page review-page">
      <Link className="review-back" to={`/attendance?week=${week.weekEnding}`}><ArrowLeft size={16} /> Back to attendance</Link>
      <header className="review-heading"><div><p className="eyebrow">REVIEW & CLOSE</p><h1>Check the week</h1><p>{formatWeekRange(week.weekStart, week.weekEnding)}</p></div><span className={`week-state week-state--${week.state.toLowerCase()}`}>{stateLabel[week.state]}</span></header>

      {actionError && <div className="attendance-error" role="alert"><AlertTriangle size={17} />{actionError instanceof ApiError ? actionError.message : 'The action could not be completed. Please try again.'}</div>}

      {(['CLOSED', 'SENT'] as const).includes(week.state as 'CLOSED' | 'SENT') && <section className="closed-banner"><span>{week.state === 'SENT' ? <CheckCircle2 size={22} /> : <LockKeyhole size={22} />}</span><div><p className="eyebrow">{week.state === 'SENT' ? 'REPORT SENT' : 'WEEK CLOSED'} · VERSION {week.closureVersion}</p><h2>This attendance record is locked.</h2><p>Closed by {week.closedByName} on {week.closedAt ? formatDateTime(week.closedAt) : '—'}. The immutable version remains available in Reports.</p><Link className="closed-banner__report" to={`/reports?weekId=${week.id}&weekEnding=${week.weekEnding}`}><FileText size={15} /> Open payroll reports <ChevronRight size={15} /></Link></div></section>}

      <section className="review-metrics">
        <article><span><CheckCircle2 size={19} /></span><div><small>COMPLETENESS</small><strong>{validation?.valid ? 'Ready' : `${validation?.issues.length ?? 0} issues`}</strong></div></article>
        <article><span><Users size={19} /></span><div><small>STAFF</small><strong>{week.staff.length}</strong></div></article>
        <article><span><Clock3 size={19} /></span><div><small>WORKED DAYS</small><strong>{totalWorked}</strong></div></article>
        <article><span><AlertTriangle size={19} /></span><div><small>EXCEPTIONS</small><strong>{validation?.counts.exceptions ?? 0}</strong></div></article>
      </section>

      {week.state === 'DRAFT' && !validation?.valid && <section className="review-issues">
        <div className="review-section-heading"><div><p className="eyebrow">ACTION REQUIRED</p><h2>Resolve before marking ready</h2></div><span>{validation?.issues.length} issues</span></div>
        {missingIssues.length > 0 && <div className="missing-issues"><header><AlertTriangle size={18} /><div><h3>Missing attendance</h3><p>Complete these entries in the weekly register.</p></div><Link to={`/attendance?week=${week.weekEnding}`}>Open register <ChevronRight size={16} /></Link></header><div>{missingIssues.slice(0, 12).map((issue, index) => <p key={`${issue.weeklyStaffId}-${issue.date}-${index}`}><strong>{issue.staffName ?? 'Week'}</strong><span>{issue.date ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${issue.date}T00:00:00Z`)) : issue.message}</span></p>)}{missingIssues.length > 12 && <p className="missing-issues__more">+ {missingIssues.length - 12} more issues</p>}</div></div>}
        {detailIssues.map((issue, index) => { const entry = findIssueEntry(week, issue); return entry ? <ReviewIssueDetails key={`${issue.weeklyStaffId}-${issue.date}-${index}`} issue={issue} record={entry.record} day={entry.day} saving={detailMutation.isPending} onSave={(details) => detailMutation.mutate({ ...entry, ...details })} /> : null; })}
      </section>}

      <section className="review-summary">
        <div className="review-section-heading"><div><p className="eyebrow">WEEKLY SUMMARY</p><h2>Attendance totals</h2></div><div className="review-summary__totals"><span>Worked <strong>{totalWorked}</strong></span><span>Holiday <strong>{totalHoliday}</strong></span><span>Sick <strong>{totalSick}</strong></span></div></div>
        <div className="review-summary__table"><div className="review-summary__head"><span>Staff member</span><span>Worked</span><span>Sick</span><span>Holiday</span><span>Late</span><span>AWOL</span></div>{week.staff.map((record) => <div className="review-summary__row" key={record.id}><span><strong>{record.fullName}</strong><small>{record.roleTitle}</small></span><span>{record.totals.worked}</span><span>{record.totals.sick}</span><span>{record.totals.holiday}</span><span>{record.totals.late}</span><span>{record.totals.awol}</span></div>)}</div>
      </section>

      <section className="review-actions">
        {week.state === 'DRAFT' && <><div><h2>{validation?.valid ? 'Everything checks out.' : 'The week still needs attention.'}</h2><p>{validation?.valid ? 'Mark it ready to lock editing before final closure.' : 'Resolve every issue above, then run the final review.'}</p></div><div><Link className="secondary-button" to={`/attendance?week=${week.weekEnding}`}>Continue editing</Link><button className="primary-button" disabled={!validation?.valid || readyMutation.isPending} onClick={() => readyMutation.mutate()}><FileCheck2 size={17} />{readyMutation.isPending ? 'Updating…' : 'Mark ready for review'}</button></div></>}
        {week.state === 'READY_FOR_REVIEW' && <><div><h2>Ready for final closure.</h2><p>Editing is locked. Closing creates an immutable attendance version.</p></div>{confirmClose ? <div className="close-confirm"><p>Close this week now?</p><button className="secondary-button" onClick={() => setConfirmClose(false)}>Cancel</button><button className="primary-button" disabled={closeMutation.isPending} onClick={() => closeMutation.mutate()}>{closeMutation.isPending ? 'Closing…' : 'Confirm close'}</button></div> : <div><button className="secondary-button" disabled={draftMutation.isPending} onClick={() => draftMutation.mutate()}>{draftMutation.isPending ? 'Updating…' : 'Return to editing'}</button><button className="primary-button" onClick={() => setConfirmClose(true)}><LockKeyhole size={17} /> Close week</button></div>}</>}
        {(['CLOSED', 'SENT'] as const).includes(week.state as 'CLOSED' | 'SENT') && <><div><h2>Need to make a correction?</h2><p>Reopening keeps version {week.closureVersion} and requires a reason for the audit trail.</p></div>{showReopen ? <div className="reopen-form"><textarea rows={2} maxLength={500} value={reopenReason} onChange={(event) => setReopenReason(event.target.value)} placeholder="Reason for reopening (minimum 5 characters)" /><div><button className="secondary-button" onClick={() => setShowReopen(false)}>Cancel</button><button className="primary-button" disabled={reopenReason.trim().length < 5 || reopenMutation.isPending} onClick={() => reopenMutation.mutate()}>{reopenMutation.isPending ? 'Reopening…' : 'Reopen week'}</button></div></div> : <button className="secondary-button" onClick={() => setShowReopen(true)}><RotateCcw size={17} /> Reopen with reason</button>}</>}
      </section>

      {(versionsQuery.data?.versions.length ?? 0) > 0 && <section className="version-history"><p className="eyebrow">VERSION HISTORY</p>{versionsQuery.data?.versions.map((version) => <div key={version.id}><span>V{version.versionNumber}</span><p><strong>Closed by {version.createdByName}</strong><small>{formatDateTime(version.createdAt)}</small></p><Check size={16} /></div>)}</section>}
    </main>
  );
}
