import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { generatePayrollExcel, generatePayrollPdf } from '../src/modules/reports/report-generator.js';
import { reportSnapshotSchema } from '../src/modules/reports/report-snapshot.js';

const zero = { worked: 0, sick: 0, holiday: 0, training: 0, unpaid: 0, late: 0, awol: 0 };
const snapshot = reportSnapshotSchema.parse({
  week: {
    id: 'week', weekStart: '2026-07-19', weekEnding: '2026-07-25', state: 'CLOSED', closureVersion: 1,
    staff: [{ id: 'staff', fullName: 'Alex Morgan', roleTitle: 'Stylist', paymentType: 'PAYE', weeklyComment: 'Model night', days: Array.from({ length: 7 }, (_, index) => ({ date: `2026-07-${19 + index}`, statusCode: index < 5 ? 'IN' : 'DO', comment: '', lateMinutes: null })), totals: { ...zero, worked: 5 } }],
  },
  statuses: [{ code: 'IN', label: 'In work', weights: { ...zero, worked: 1 }, calculationVersion: 1 }, { code: 'DO', label: 'Day off', weights: zero, calculationVersion: 1 }],
  closedAt: '2026-07-25T18:00:00.000Z', closedBy: { id: 'user', name: 'Salon Manager' },
});

describe('payroll report generators', () => {
  it('creates a valid PDF buffer', async () => { const pdf = await generatePayrollPdf(snapshot, 'Salon Manager', new Date('2026-07-25T18:05:00Z')); expect(pdf.subarray(0, 4).toString()).toBe('%PDF'); expect(pdf.byteLength).toBeGreaterThan(1_000); });
  it('creates an XLSX workbook with the three required sheets', async () => {
    const excel = await generatePayrollExcel(snapshot, 'Salon Manager', new Date('2026-07-25T18:05:00Z'));
    expect(excel.subarray(0, 2).toString()).toBe('PK'); expect(excel.byteLength).toBeGreaterThan(1_000);
    const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(excel as unknown as ArrayBuffer);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Summary', 'Daily Attendance', 'Codes']);
  });
});
