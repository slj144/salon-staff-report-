import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowUpRight, Download, FileCheck2, FileSpreadsheet, FileText, LoaderCircle, Mail, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError, reportDownloadUrl, reportsApi } from '../../lib/api';
import type { PayrollReport } from '../../types';
import { formatWeekRange } from '../attendance/attendance-date';
import { EmailReportPanel } from './EmailReportPanel';

function formatDateTime(value: string) { return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
function formatSize(bytes: number) { return bytes > 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1_000))} KB`; }

function ReportActions({ report, onEmail }: { report: PayrollReport; onEmail: () => void }) {
  if (report.status !== 'READY') return <span className={`report-status report-status--${report.status.toLowerCase()}`}>{report.status === 'GENERATING' ? <LoaderCircle size={13} /> : <AlertCircle size={13} />}{report.status === 'GENERATING' ? 'Generating' : 'Failed'}</span>;
  return <div className="report-actions"><a href={reportDownloadUrl(report.id, 'pdf', true)} target="_blank" rel="noreferrer"><ArrowUpRight size={15} /> View PDF</a><a href={reportDownloadUrl(report.id, 'pdf')}><Download size={15} /> PDF</a><a href={reportDownloadUrl(report.id, 'excel')}><FileSpreadsheet size={15} /> Excel</a><button type="button" onClick={onEmail}><Mail size={15} /> Email</button></div>;
}

export function ReportsPage() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const weekId = params.get('weekId');
  const weekEnding = params.get('weekEnding');
  const [notice, setNotice] = useState<string | null>(null);
  const [emailReport, setEmailReport] = useState<PayrollReport | null>(null);
  const reportsQuery = useQuery({ queryKey: ['reports'], queryFn: reportsApi.list, refetchInterval: (query) => query.state.data?.reports.some((report) => report.status === 'GENERATING') ? 2_000 : false });
  const generateMutation = useMutation({
    mutationFn: () => reportsApi.generate(weekId!),
    onSuccess: ({ report, created }) => {
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
      setNotice(created ? `Version ${report.versionNumber} report created successfully.` : `Version ${report.versionNumber} report was already available.`);
      setParams({}, { replace: true });
    },
  });
  useEffect(() => { if (!weekId) generateMutation.reset(); }, [weekId]);

  return (
    <main className="page reports-page">
      <header className="page-heading reports-heading"><div><p className="eyebrow">PAYROLL ARCHIVE</p><h1>Reports</h1><p>Immutable attendance summaries, ready to review and share with the accountant.</p></div></header>
      {notice && <div className="success-notice" role="status"><span>{notice}</span><button onClick={() => setNotice(null)} aria-label="Dismiss">×</button></div>}
      {weekId && <section className="generate-report-banner"><span><FileCheck2 size={23} /></span><div><p className="eyebrow">CLOSED WEEK READY</p><h2>{weekEnding ? `Week ending ${new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${weekEnding}T00:00:00Z`))}` : 'Generate payroll report'}</h2><p>Create PDF and Excel from the immutable closed version.</p></div><button className="primary-button" disabled={generateMutation.isPending} onClick={() => generateMutation.mutate()}>{generateMutation.isPending ? <><LoaderCircle className="spin" size={17} /> Generating files…</> : <><Plus size={17} /> Generate report</>}</button></section>}
      {generateMutation.error && <div className="attendance-error" role="alert"><AlertCircle size={17} />{generateMutation.error instanceof ApiError ? generateMutation.error.message : 'The report could not be generated.'}</div>}

      <section className="reports-archive">
        <div className="reports-archive__heading"><p>{reportsQuery.isLoading ? 'Loading archive…' : `${reportsQuery.data?.total ?? 0} ${(reportsQuery.data?.total ?? 0) === 1 ? 'report' : 'reports'}`}</p></div>
        {reportsQuery.isError ? <div className="staff-empty"><AlertCircle size={31} /><h2>We couldn’t load the archive</h2><button className="secondary-button" onClick={() => void reportsQuery.refetch()}>Try again</button></div> : reportsQuery.isLoading ? <div className="attendance-loading"><span /><span /><span /></div> : reportsQuery.data?.reports.length === 0 ? <div className="staff-empty reports-empty"><FileText size={31} /><h2>No payroll reports yet</h2><p>Complete and close an attendance week, then generate its first report.</p></div> : <div className="reports-table"><div className="reports-table__head"><span>Week</span><span>Version</span><span>Generated</span><span>Files</span></div>{reportsQuery.data?.reports.map((report) => <article className="report-row" key={report.id}><div className="report-row__week"><span><FileText size={19} /></span><div><strong>{formatWeekRange(report.weekStart, report.weekEnding)}</strong><small>Payroll attendance summary</small></div></div><div><span className="version-pill">V{report.versionNumber}</span></div><div className="report-row__generated"><strong>{report.generatedByName}</strong><small>{report.generatedAt ? formatDateTime(report.generatedAt) : 'Generation pending'}</small></div><div><ReportActions report={report} onEmail={() => setEmailReport(report)} />{report.status === 'READY' && <small className="report-sizes">{formatSize(report.pdfSize)} · {formatSize(report.excelSize)}</small>}</div></article>)}</div>}
      </section>
      {emailReport && <EmailReportPanel report={emailReport} onClose={() => setEmailReport(null)} />}
    </main>
  );
}
