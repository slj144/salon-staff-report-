import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { env } from '../../config/env.js';

export function reportStorageRoot(): string {
  return isAbsolute(env.REPORT_STORAGE_PATH) ? env.REPORT_STORAGE_PATH : resolve(process.cwd(), env.REPORT_STORAGE_PATH);
}

export function resolveReportFile(relativePath: string): string {
  const root = reportStorageRoot();
  const target = resolve(root, relativePath);
  if (target !== root && !target.startsWith(`${root}${sep}`)) throw new Error('Invalid report storage path');
  return target;
}

export async function storeReportFiles(reportId: string, fileStem: string, pdf: Buffer, excel: Buffer) {
  const directory = resolveReportFile(reportId);
  await mkdir(directory, { recursive: true });
  const pdfPath = resolve(directory, `${fileStem}.pdf`);
  const excelPath = resolve(directory, `${fileStem}.xlsx`);
  await Promise.all([writeFile(pdfPath, pdf), writeFile(excelPath, excel)]);
  return {
    pdfRelativePath: relative(reportStorageRoot(), pdfPath),
    excelRelativePath: relative(reportStorageRoot(), excelPath),
    pdfHash: createHash('sha256').update(pdf).digest('hex'),
    excelHash: createHash('sha256').update(excel).digest('hex'),
    pdfSize: pdf.byteLength,
    excelSize: excel.byteLength,
  };
}

export async function readStoredReport(relativePath: string): Promise<Buffer> {
  return readFile(resolveReportFile(relativePath));
}

