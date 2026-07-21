import type { AttendanceWeights } from './attendance-status.model.js';

export type AttendanceTotals = AttendanceWeights;

export function calculateAttendanceTotals(
  statusCodes: Array<string | null>,
  weightsByCode: ReadonlyMap<string, AttendanceWeights>,
): AttendanceTotals {
  const totals: AttendanceTotals = { worked: 0, sick: 0, holiday: 0, training: 0, unpaid: 0, late: 0, awol: 0 };
  for (const code of statusCodes) {
    if (!code) continue;
    const weights = weightsByCode.get(code);
    if (!weights) continue;
    totals.worked += weights.worked;
    totals.sick += weights.sick;
    totals.holiday += weights.holiday;
    totals.training += weights.training;
    totals.unpaid += weights.unpaid;
    totals.late += weights.late;
    totals.awol += weights.awol;
  }
  return totals;
}

