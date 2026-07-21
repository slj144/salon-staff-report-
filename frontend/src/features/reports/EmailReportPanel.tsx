import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, FileSpreadsheet, FileText, Mail, Paperclip, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiError, emailApi } from '../../lib/api';
import type { PayrollReport } from '../../types';

function formatSize(bytes: number) { return bytes > 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1_000))} KB`; }
function formatDateTime(value: string) { return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }

export function EmailReportPanel({ report, onClose }: { report: PayrollReport; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [to, setTo] = useState(''); const [cc, setCc] = useState(''); const [subject, setSubject] = useState(''); const [body, setBody] = useState('');
  const [confirming, setConfirming] = useState(false); const [sent, setSent] = useState(false);
  const requestId = useRef<string | null>(null);
  const previewQuery = useQuery({ queryKey: ['email-preview', report.id], queryFn: () => emailApi.preview(report.id) });
  const deliveriesQuery = useQuery({ queryKey: ['email-deliveries', report.id], queryFn: () => emailApi.deliveries(report.id) });
  useEffect(() => { if (previewQuery.data) { setTo(previewQuery.data.preview.to); setCc(previewQuery.data.preview.cc.join(', ')); setSubject(previewQuery.data.preview.subject); setBody(previewQuery.data.preview.body); } }, [previewQuery.data]);
  const sendMutation = useMutation({
    mutationFn: () => emailApi.send(report.id, { clientRequestId: requestId.current ?? crypto.randomUUID(), to: to.trim(), cc: cc.split(',').map((email) => email.trim()).filter(Boolean), subject: subject.trim(), body: body.trim() }),
    onSuccess: () => { requestId.current = null; setSent(true); setConfirming(false); void queryClient.invalidateQueries({ queryKey: ['email-deliveries', report.id] }); },
  });
  const preview = previewQuery.data?.preview;
  const canReview = Boolean(to.trim() && subject.trim() && body.trim()) && !previewQuery.isLoading;

  return <><button className="drawer-backdrop" aria-label="Close email panel" onClick={onClose} /><aside className="email-drawer" role="dialog" aria-modal="true" aria-labelledby="email-panel-title"><header><div><p className="eyebrow">MANUAL DELIVERY</p><h2 id="email-panel-title">Send to accountant</h2></div><button onClick={onClose} aria-label="Close"><X size={21} /></button></header><div className="email-drawer__content">
    {previewQuery.isLoading ? <div className="attendance-loading"><span /><span /></div> : previewQuery.isError || !preview ? <div className="attendance-error"><AlertCircle size={17} />Could not prepare the email preview.</div> : <>
      <div className={`email-mode email-mode--${preview.provider.toLowerCase()}`}><Mail size={17} /><div><strong>{preview.provider === 'LOCAL_PREVIEW' ? 'Local preview — no real email will be sent' : `Sending from ${preview.from}`}</strong><span>{preview.provider === 'LOCAL_PREVIEW' ? 'Confirmation creates a private .eml file for testing.' : 'The provider will receive the message only after your final confirmation.'}</span></div></div>
      {sent && <div className="email-sent"><CheckCircle2 size={20} /><div><strong>Email accepted successfully</strong><span>{preview.provider === 'LOCAL_PREVIEW' ? 'The local .eml preview was created.' : 'The SMTP provider accepted the message.'}</span></div></div>}
      {sendMutation.error && <div className="attendance-error"><AlertCircle size={17} />{sendMutation.error instanceof ApiError ? sendMutation.error.message : 'Email delivery failed.'}</div>}
      <div className="email-fields"><div className="field"><label htmlFor="email-to">To</label><input id="email-to" type="email" value={to} onChange={(event) => { setTo(event.target.value); setConfirming(false); }} placeholder="Accountant email" /></div><div className="field"><label htmlFor="email-cc">CC <span>(optional, comma separated)</span></label><input id="email-cc" value={cc} onChange={(event) => { setCc(event.target.value); setConfirming(false); }} /></div><div className="field"><label htmlFor="email-subject">Subject</label><input id="email-subject" value={subject} onChange={(event) => { setSubject(event.target.value); setConfirming(false); }} /></div><div className="field"><label htmlFor="email-body">Message</label><textarea id="email-body" rows={8} value={body} onChange={(event) => { setBody(event.target.value); setConfirming(false); }} /></div></div>
      <section className="email-attachments"><p><Paperclip size={15} /> ATTACHMENTS</p>{preview.attachments.map((attachment) => <div key={attachment.filename}><span>{attachment.filename.endsWith('.pdf') ? <FileText size={18} /> : <FileSpreadsheet size={18} />}</span><p><strong>{attachment.filename}</strong><small>{formatSize(attachment.size)}</small></p><CheckCircle2 size={15} /></div>)}</section>
      <div className="email-confirm-area">{confirming ? <div className="manual-confirm"><p><strong>Send this email now?</strong><span>This action is manual and will be recorded in the delivery history.</span></p><button className="secondary-button" onClick={() => setConfirming(false)}>Go back</button><button className="primary-button" disabled={sendMutation.isPending} onClick={() => sendMutation.mutate()}>{sendMutation.isPending ? 'Sending…' : <><Send size={16} /> Confirm send</>}</button></div> : <button className="primary-button" disabled={!canReview} onClick={() => { requestId.current ??= crypto.randomUUID(); setConfirming(true); }}><Send size={16} /> Review & confirm</button>}</div>
      <section className="delivery-history"><p className="eyebrow">DELIVERY HISTORY</p>{deliveriesQuery.data?.deliveries.length ? deliveriesQuery.data.deliveries.map((delivery) => <div key={delivery.id}><span className={`delivery-dot delivery-dot--${delivery.status.toLowerCase()}`} /><p><strong>{delivery.status === 'SENT' ? `Sent to ${delivery.to}` : `Failed to ${delivery.to}`}</strong><small>{delivery.sentByName} · {formatDateTime(delivery.sentAt ?? delivery.createdAt)}</small></p><em>{delivery.provider === 'LOCAL_PREVIEW' ? 'LOCAL' : 'SMTP'}</em></div>) : <span className="delivery-history__empty">No previous delivery attempts for this report.</span>}</section>
    </>}
  </div></aside></>;
}
