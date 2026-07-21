import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import type { ReportSnapshot } from './report-snapshot.js';

const black = '141414';
const warmWhite = 'FFFCFA';
const grey = '6F6762';

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

function paymentLabel(value: 'PAYE' | 'SELF_EMPLOYED'): string {
  return value === 'PAYE' ? 'PAYE' : 'Self-employed';
}

export async function generatePayrollPdf(snapshot: ReportSnapshot, generatedBy: string, generatedAt: Date): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 34, bufferPages: true, info: { Title: `Method Payroll Attendance ${snapshot.week.weekEnding}`, Author: 'Method Hair Salon' } });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const completed = new Promise<Buffer>((resolveBuffer, reject) => {
    doc.on('end', () => resolveBuffer(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const pageWidth = doc.page.width;
  const usableWidth = pageWidth - 68;
  const logoPath = resolve(process.cwd(), 'assets/method-monogram-dark.png');
  doc.rect(0, 0, pageWidth, 94).fill(`#${black}`);
  if (existsSync(logoPath)) doc.image(logoPath, 34, 22, { width: 49, height: 49 });
  doc.fillColor(`#${warmWhite}`).font('Helvetica-Bold').fontSize(9).text('METHOD', 94, 29, { characterSpacing: 2.2 });
  doc.font('Helvetica').fontSize(6).fillColor('#B9B3AF').text('BUILT ON STANDARDS', 94, 46, { characterSpacing: 1.2 });
  doc.font('Helvetica-Bold').fontSize(20).fillColor(`#${warmWhite}`).text('Payroll Attendance Summary', 320, 26, { width: 450, align: 'right' });
  doc.font('Helvetica').fontSize(8).fillColor('#CFC9C5').text(`${displayDate(snapshot.week.weekStart)} — ${displayDate(snapshot.week.weekEnding)}  ·  Version ${snapshot.week.closureVersion}`, 320, 55, { width: 450, align: 'right' });

  doc.y = 114;
  doc.fillColor(`#${grey}`).font('Helvetica').fontSize(7).text(`Generated ${generatedAt.toLocaleString('en-GB')} by ${generatedBy}`);
  doc.moveDown(.4).fontSize(6.5).text('Attendance summary only — not a salary, tax, National Insurance, pension or payslip calculation.');
  doc.moveDown(1.3);

  const columns = [
    { key: 'name', label: 'STAFF', width: 145 }, { key: 'role', label: 'ROLE', width: 135 },
    { key: 'worked', label: 'WORKED', width: 55 }, { key: 'sick', label: 'SICK', width: 48 },
    { key: 'holiday', label: 'HOLIDAY', width: 55 }, { key: 'training', label: 'TRAINING', width: 55 },
    { key: 'unpaid', label: 'UNPAID', width: 52 }, { key: 'late', label: 'LATE', width: 42 }, { key: 'awol', label: 'AWOL', width: 42 },
  ] as const;

  function tableHeader(label: string) {
    if (doc.y > doc.page.height - 105) doc.addPage();
    doc.font('Helvetica-Bold').fontSize(10).fillColor(`#${black}`).text(label, 34, doc.y);
    doc.moveDown(.55);
    let x = 34;
    const y = doc.y;
    doc.rect(34, y, usableWidth, 20).fill(`#${black}`);
    for (const column of columns) {
      doc.fillColor(`#${warmWhite}`).font('Helvetica-Bold').fontSize(5.5).text(column.label, x + 5, y + 7, { width: column.width - 10, align: ['name', 'role'].includes(column.key) ? 'left' : 'center' });
      x += column.width;
    }
    doc.y = y + 20;
  }

  function tableRow(staff: ReportSnapshot['week']['staff'][number], index: number) {
    if (doc.y > doc.page.height - 54) { doc.addPage(); tableHeader(`${paymentLabel(staff.paymentType)} — continued`); }
    const y = doc.y;
    if (index % 2 === 0) doc.rect(34, y, usableWidth, 22).fill('#F6F2EF');
    const values = [staff.fullName, staff.roleTitle, staff.totals.worked, staff.totals.sick, staff.totals.holiday, staff.totals.training, staff.totals.unpaid, staff.totals.late, staff.totals.awol];
    let x = 34;
    columns.forEach((column, columnIndex) => {
      doc.fillColor(`#${black}`).font(columnIndex < 2 ? 'Helvetica' : 'Helvetica-Bold').fontSize(6.8).text(String(values[columnIndex]), x + 5, y + 7, { width: column.width - 10, align: columnIndex < 2 ? 'left' : 'center', ellipsis: true });
      x += column.width;
    });
    doc.y = y + 22;
  }

  for (const type of ['PAYE', 'SELF_EMPLOYED'] as const) {
    const staff = snapshot.week.staff.filter((record) => record.paymentType === type);
    if (!staff.length) continue;
    tableHeader(`${paymentLabel(type)} staff`);
    staff.forEach(tableRow);
    doc.moveDown(1.1);
  }

  const totals = snapshot.week.staff.reduce((sum, record) => ({
    worked: sum.worked + record.totals.worked, sick: sum.sick + record.totals.sick, holiday: sum.holiday + record.totals.holiday,
    training: sum.training + record.totals.training, unpaid: sum.unpaid + record.totals.unpaid, late: sum.late + record.totals.late, awol: sum.awol + record.totals.awol,
  }), { worked: 0, sick: 0, holiday: 0, training: 0, unpaid: 0, late: 0, awol: 0 });

  if (doc.y > doc.page.height - 150) doc.addPage();
  doc.font('Helvetica-Bold').fontSize(10).fillColor(`#${black}`).text('Weekly breakdown');
  doc.moveDown(.6);
  const categories = [
    ['Worked days', 'worked'], ['Sick days', 'sick'], ['Holiday days', 'holiday'], ['Training days', 'training'], ['Unpaid leave', 'unpaid'], ['Late occasions', 'late'], ['AWOL', 'awol'],
  ] as const;
  const cardWidth = usableWidth / categories.length;
  const cardsY = doc.y;
  categories.forEach(([label, key], index) => {
    const x = 34 + index * cardWidth;
    doc.rect(x, cardsY, cardWidth - 5, 38).strokeColor('#DED8D3').stroke();
    doc.font('Helvetica').fontSize(5.5).fillColor(`#${grey}`).text(label.toUpperCase(), x + 7, cardsY + 8, { width: cardWidth - 19 });
    doc.font('Helvetica-Bold').fontSize(13).fillColor(`#${black}`).text(String(totals[key]), x + 7, cardsY + 19);
  });
  doc.y = cardsY + 51;

  const notable = categories.slice(1).map(([label, key]) => ({ label, names: snapshot.week.staff.filter((record) => record.totals[key] > 0).map((record) => `${record.fullName} (${record.totals[key]})`) })).filter((item) => item.names.length);
  if (notable.length) {
    doc.font('Helvetica-Bold').fontSize(8).text('Employees by category'); doc.moveDown(.5);
    notable.forEach((item) => { doc.font('Helvetica-Bold').fontSize(6.5).fillColor(`#${black}`).text(`${item.label}: `, { continued: true }); doc.font('Helvetica').fillColor(`#${grey}`).text(item.names.join(', ')); });
  }
  const comments = snapshot.week.staff.filter((record) => record.weeklyComment);
  if (comments.length) {
    doc.moveDown(.7).font('Helvetica-Bold').fontSize(8).fillColor(`#${black}`).text('Comments'); doc.moveDown(.4);
    comments.forEach((record) => doc.font('Helvetica').fontSize(6.5).fillColor(`#${grey}`).text(`${record.fullName}: ${record.weeklyComment}`));
  }

  const range = doc.bufferedPageRange();
  for (let page = range.start; page < range.start + range.count; page += 1) {
    doc.switchToPage(page);
    doc.font('Helvetica').fontSize(5.5).fillColor('#8D8580').text(`METHOD HAIR SALON · CONFIDENTIAL · PAGE ${page + 1} OF ${range.count}`, 34, doc.page.height - 22, { width: usableWidth, align: 'center' });
  }
  doc.end();
  return completed;
}

export async function generatePayrollExcel(snapshot: ReportSnapshot, generatedBy: string, generatedAt: Date): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Method Hair Salon';
  workbook.created = generatedAt;
  workbook.modified = generatedAt;
  workbook.subject = 'Weekly payroll attendance summary';

  const summary = workbook.addWorksheet('Summary', { views: [{ state: 'frozen', ySplit: 6 }] });
  summary.mergeCells('A1:J1'); summary.getCell('A1').value = 'METHOD HAIR SALON — PAYROLL ATTENDANCE SUMMARY';
  summary.getCell('A2').value = 'Week'; summary.getCell('B2').value = `${displayDate(snapshot.week.weekStart)} — ${displayDate(snapshot.week.weekEnding)}`;
  summary.getCell('D2').value = 'Version'; summary.getCell('E2').value = snapshot.week.closureVersion;
  summary.getCell('G2').value = 'Generated by'; summary.getCell('H2').value = generatedBy;
  summary.getCell('A3').value = 'Generated at'; summary.getCell('B3').value = generatedAt.toLocaleString('en-GB');
  summary.mergeCells('A4:J4'); summary.getCell('A4').value = 'Attendance summary only — not a salary, tax, National Insurance, pension or payslip calculation.';
  const headers = ['Staff', 'Payment Type', 'Role', 'Worked', 'Sick', 'Holiday', 'Training', 'Unpaid', 'Late', 'AWOL', 'Comments'];
  summary.addRow([]); summary.addRow(headers);
  for (const type of ['PAYE', 'SELF_EMPLOYED'] as const) {
    for (const staff of snapshot.week.staff.filter((record) => record.paymentType === type)) {
      summary.addRow([staff.fullName, paymentLabel(staff.paymentType), staff.roleTitle, staff.totals.worked, staff.totals.sick, staff.totals.holiday, staff.totals.training, staff.totals.unpaid, staff.totals.late, staff.totals.awol, staff.weeklyComment]);
    }
  }
  const totalRow = summary.addRow(['TOTAL', '', '', ...(['worked','sick','holiday','training','unpaid','late','awol'] as const).map((key) => snapshot.week.staff.reduce((sum, staff) => sum + staff.totals[key], 0)), '']);

  const daily = workbook.addWorksheet('Daily Attendance', { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
  daily.addRow(['Staff', 'Payment Type', 'Role', ...snapshot.week.staff[0]?.days.map((day) => `${new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.date}T00:00:00Z`))} ${day.date}`) ?? [], 'Weekly Comment']);
  snapshot.week.staff.forEach((staff) => daily.addRow([staff.fullName, paymentLabel(staff.paymentType), staff.roleTitle, ...staff.days.map((day) => day.statusCode ?? ''), staff.weeklyComment]));

  const codes = workbook.addWorksheet('Codes');
  codes.addRow(['Code', 'Meaning', 'Worked', 'Sick', 'Holiday', 'Training', 'Unpaid', 'Late', 'AWOL', 'Calculation Version']);
  snapshot.statuses.forEach((status) => codes.addRow([status.code, status.label, status.weights.worked, status.weights.sick, status.weights.holiday, status.weights.training, status.weights.unpaid, status.weights.late, status.weights.awol, status.calculationVersion]));

  for (const sheet of workbook.worksheets) {
    sheet.getRow(sheet.name === 'Summary' ? 6 : 1).eachCell((cell) => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${black}` } }; cell.font = { bold: true, color: { argb: `FF${warmWhite}` }, size: 10 }; cell.alignment = { vertical: 'middle' }; });
    sheet.columns.forEach((column, index) => { column.width = index === 0 ? 24 : index === 2 ? 24 : index === sheet.columnCount - 1 ? 38 : 14; });
    sheet.eachRow((row, rowNumber) => { if (rowNumber % 2 === 1 && rowNumber > 1) row.eachCell((cell) => { if (!cell.fill || cell.fill.type !== 'pattern') cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F3F0' } }; }); });
  }
  summary.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${black}` } }; summary.getCell('A1').font = { bold: true, color: { argb: `FF${warmWhite}` }, size: 16 };
  summary.getRow(1).height = 30; summary.getRow(6).height = 24; totalRow.font = { bold: true }; totalRow.eachCell((cell) => { cell.border = { top: { style: 'thin', color: { argb: `FF${black}` } } }; });
  summary.autoFilter = { from: 'A6', to: 'K6' }; daily.autoFilter = { from: 'A1', to: `${daily.getColumn(daily.columnCount).letter}1` }; codes.autoFilter = { from: 'A1', to: 'J1' };
  summary.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
  daily.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
