import { MessageSquareText } from 'lucide-react';
import { useEffect, useState } from 'react';

interface WeeklyCommentProps {
  value: string;
  disabled: boolean;
  onSave: (value: string) => void;
}

export function WeeklyComment({ value, disabled, onSave }: WeeklyCommentProps) {
  const [current, setCurrent] = useState(value);
  const [open, setOpen] = useState(Boolean(value));
  useEffect(() => setCurrent(value), [value]);

  if (!open) {
    return <button className="comment-trigger" type="button" onClick={() => setOpen(true)}><MessageSquareText size={15} /><span>{value ? 'Edit note' : 'Add note'}</span></button>;
  }

  return (
    <div className="weekly-comment">
      <textarea
        value={current}
        rows={2}
        maxLength={1_000}
        disabled={disabled}
        placeholder="Optional payroll context"
        aria-label="Weekly comment"
        onChange={(event) => setCurrent(event.target.value)}
        onBlur={() => { if (current.trim() !== value) onSave(current.trim()); }}
      />
      {!current && <button type="button" onClick={() => setOpen(false)}>Close</button>}
    </div>
  );
}

