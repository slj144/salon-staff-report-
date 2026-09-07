import { AttendanceStatus, type AttendanceWeights } from './attendance-status.model.js';

const zero: AttendanceWeights = { worked: 0, sick: 0, holiday: 0, training: 0, unpaid: 0, late: 0, awol: 0 };
const statuses = [
  { code: 'IN', label: 'In work', description: 'Worked in the salon.', weights: { ...zero, worked: 1 } },
  { code: 'DO', label: 'Day off', description: 'Normal rostered day off.', weights: zero },
  { code: 'H', label: 'Holiday', description: 'Full day of holiday.', weights: { ...zero, holiday: 1 } },
  { code: 'HD', label: 'Half-day holiday', description: 'Half holiday and half worked.', weights: { ...zero, worked: 0.5, holiday: 0.5 } },
  { code: 'SK', label: 'Sick leave', description: 'Full day of sickness.', weights: { ...zero, sick: 1 } },
  { code: 'HS', label: 'Half-day sick leave', description: 'Half sickness and half worked.', weights: { ...zero, worked: 0.5, sick: 0.5 } },
  { code: 'TR', label: 'Training', description: 'Attended approved training.', weights: { ...zero, worked: 1, training: 1 } },
  { code: 'UL', label: 'Unpaid leave', description: 'Approved unpaid leave.', weights: { ...zero, unpaid: 1 } },
  { code: 'AW', label: 'Absent without leave', description: 'Unauthorised absence; comment required at review.', weights: { ...zero, awol: 1 }, requiresComment: true },
  { code: 'LA', label: 'Late', description: 'Worked but arrived late; details required at review.', weights: { ...zero, worked: 1, late: 1 }, requiresLateMinutes: true },
  { code: 'CO', label: 'College', description: 'Attended college.', weights: { ...zero, worked: 1 } },
  { code: 'ML', label: 'Maternity leave', description: 'Maternity leave.', weights: zero },
  { code: 'AS', label: 'Working at another salon', description: 'Worked at another salon.', weights: { ...zero, worked: 1 } },
  { code: 'FS', label: 'Future starter', description: 'Not yet started employment.', weights: zero },
  { code: 'BH', label: 'Bank holiday', description: 'Statutory bank holiday.', weights: { ...zero, holiday: 1 } },
];

export async function ensureAttendanceStatuses(): Promise<void> {
  await Promise.all(
    statuses.map((status, index) =>
      AttendanceStatus.updateOne(
        { code: status.code },
        {
          $setOnInsert: {
            ...status,
            requiresComment: status.requiresComment ?? false,
            requiresLateMinutes: status.requiresLateMinutes ?? false,
            sortOrder: index + 1,
            isActive: true,
            calculationVersion: 1,
          },
        },
        { upsert: true },
      ),
    ),
  );
}

