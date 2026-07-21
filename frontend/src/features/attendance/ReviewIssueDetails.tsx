import { useEffect, useState } from 'react';
import type { AttendanceDay, ReviewIssue, WeeklyStaffRecord } from '../../types';

interface ReviewIssueDetailsProps {
  issue: ReviewIssue;
  record: WeeklyStaffRecord;
  day: AttendanceDay;
  saving: boolean;
  onSave: (input: { comment: string; lateMinutes: number | null }) => void;
}

export function ReviewIssueDetails({ issue, record, day, saving, onSave }: ReviewIssueDetailsProps) {
  const [comment, setComment] = useState(day.comment);
  const [lateMinutes, setLateMinutes] = useState(day.lateMinutes?.toString() ?? '');
  useEffect(() => { setComment(day.comment); setLateMinutes(day.lateMinutes?.toString() ?? ''); }, [day]);

  const dayLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day.date}T00:00:00Z`));
  return (
    <article className="review-detail-card">
      <header><div><span>{issue.statusCode}</span><h3>{record.fullName}</h3><p>{dayLabel} · {record.roleTitle}</p></div><strong>Needs details</strong></header>
      <div className="review-detail-card__form">
        {issue.type === 'MISSING_LATE_DETAILS' && <label><span>Minutes late</span><input type="number" min="1" max="1440" value={lateMinutes} onChange={(event) => setLateMinutes(event.target.value)} placeholder="e.g. 15" /></label>}
        <label className="review-detail-card__comment"><span>Comment</span><textarea rows={2} maxLength={1_000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder={issue.type === 'MISSING_COMMENT' ? 'Explain the unauthorised absence' : 'Optional context instead of minutes'} /></label>
        <button className="secondary-button" type="button" disabled={saving || (!comment.trim() && !lateMinutes)} onClick={() => onSave({ comment: comment.trim(), lateMinutes: lateMinutes ? Number(lateMinutes) : null })}>{saving ? 'Saving…' : 'Save details'}</button>
      </div>
    </article>
  );
}

