import type { AttendanceStatusDocument } from './attendance-status.model.js';
import type { AttendanceWeekDocument } from './attendance-week.model.js';

export type ReviewIssueType = 'MISSING_STATUS' | 'MISSING_COMMENT' | 'MISSING_LATE_DETAILS' | 'INVALID_STRUCTURE' | 'UNKNOWN_STATUS' | 'NO_STAFF';

export interface ReviewIssue {
  type: ReviewIssueType;
  weeklyStaffId?: string;
  staffName?: string;
  date?: string;
  statusCode?: string;
  message: string;
}

export interface AttendanceValidation {
  valid: boolean;
  issues: ReviewIssue[];
  counts: { missing: number; needsDetails: number; exceptions: number };
}

export function validateAttendanceWeek(
  week: Pick<AttendanceWeekDocument, 'staffRecords'>,
  statuses: Array<Pick<AttendanceStatusDocument, 'code' | 'requiresComment' | 'requiresLateMinutes'>>,
): AttendanceValidation {
  const issues: ReviewIssue[] = [];
  const statusMap = new Map(statuses.map((status) => [status.code, status]));
  let exceptions = 0;

  if (!week.staffRecords.length) issues.push({ type: 'NO_STAFF', message: 'This week has no staff members.' });

  for (const record of week.staffRecords) {
    const weeklyStaffId = record._id.toString();
    if (record.days.length !== 7) {
      issues.push({ type: 'INVALID_STRUCTURE', weeklyStaffId, staffName: record.staffNameSnapshot, message: `${record.staffNameSnapshot} does not have exactly seven attendance entries.` });
    }
    for (const day of record.days) {
      const base = { weeklyStaffId, staffName: record.staffNameSnapshot, date: day.date };
      if (!day.statusCode) {
        issues.push({ ...base, type: 'MISSING_STATUS', message: `${record.staffNameSnapshot} has no status for ${day.date}.` });
        continue;
      }
      const status = statusMap.get(day.statusCode);
      if (!status) {
        issues.push({ ...base, type: 'UNKNOWN_STATUS', statusCode: day.statusCode, message: `${day.statusCode} is not a recognised attendance status.` });
        continue;
      }
      if (!['IN', 'DO'].includes(day.statusCode)) exceptions += 1;
      const hasComment = Boolean(day.comment.trim() || record.weeklyComment.trim());
      if (status.requiresComment && !hasComment) {
        issues.push({ ...base, type: 'MISSING_COMMENT', statusCode: day.statusCode, message: `${day.statusCode} requires a comment.` });
      }
      if (status.requiresLateMinutes && !day.lateMinutes && !hasComment) {
        issues.push({ ...base, type: 'MISSING_LATE_DETAILS', statusCode: day.statusCode, message: 'Late attendance requires minutes or a comment.' });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    counts: {
      missing: issues.filter((issue) => issue.type === 'MISSING_STATUS' || issue.type === 'INVALID_STRUCTURE' || issue.type === 'NO_STAFF').length,
      needsDetails: issues.filter((issue) => issue.type === 'MISSING_COMMENT' || issue.type === 'MISSING_LATE_DETAILS').length,
      exceptions,
    },
  };
}

