import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Mail, Server, ShieldCheck } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError, settingsApi } from '../../lib/api';
import type { AuthenticatedUser } from '../../types';
import { settingsFormSchema, type SettingsFormValues } from './settings.schema';

export function SettingsPage({ user }: { user: AuthenticatedUser }) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<SettingsFormValues>({ resolver: zodResolver(settingsFormSchema), defaultValues: { salonName: '', accountantEmail: '', ccEmails: '', emailSubjectTemplate: '', emailBodyTemplate: '' } });
  useEffect(() => { if (query.data) reset({ salonName: query.data.settings.salonName, accountantEmail: query.data.settings.accountantEmail, ccEmails: query.data.settings.defaultCcEmails.join(', '), emailSubjectTemplate: query.data.settings.emailSubjectTemplate, emailBodyTemplate: query.data.settings.emailBodyTemplate }); }, [query.data, reset]);
  const mutation = useMutation({
    mutationFn: (values: SettingsFormValues) => {
      const parsed = settingsFormSchema.parse(values);
      return settingsApi.update({ salonName: parsed.salonName, accountantEmail: parsed.accountantEmail, defaultCcEmails: parsed.ccEmails.split(',').map((email) => email.trim()).filter(Boolean), emailSubjectTemplate: parsed.emailSubjectTemplate, emailBodyTemplate: parsed.emailBodyTemplate });
    },
    onSuccess: (data) => { queryClient.setQueryData(['settings'], data); reset({ salonName: data.settings.salonName, accountantEmail: data.settings.accountantEmail, ccEmails: data.settings.defaultCcEmails.join(', '), emailSubjectTemplate: data.settings.emailSubjectTemplate, emailBodyTemplate: data.settings.emailBodyTemplate }); },
  });

  if (query.isLoading) return <main className="page settings-page"><div className="attendance-loading"><span /><span /></div></main>;
  if (query.isError || !query.data) return <main className="page settings-page"><div className="staff-empty"><AlertCircle size={30} /><h2>We couldn’t load settings</h2><button className="secondary-button" onClick={() => void query.refetch()}>Try again</button></div></main>;
  const readOnly = user.role !== 'ADMIN';

  return (
    <main className="page settings-page">
      <header className="page-heading settings-heading"><div><p className="eyebrow">SYSTEM CONFIGURATION</p><h1>Settings</h1><p>Manage the non-secret details used when preparing payroll emails.</p></div></header>
      <section className="provider-card"><span><Server size={21} /></span><div><p className="eyebrow">EMAIL PROVIDER</p><h2>{query.data.settings.emailProvider === 'LOCAL_PREVIEW' ? 'Local preview mode' : 'SMTP delivery'}</h2><p>{query.data.settings.emailProvider === 'LOCAL_PREVIEW' ? 'No real email will be sent. Confirmed messages are saved privately as .eml files.' : `Messages are sent securely from ${query.data.settings.emailFrom}.`}</p></div><strong>{query.data.settings.emailProvider === 'LOCAL_PREVIEW' ? 'DEVELOPMENT' : 'CONNECTED'}</strong></section>
      {mutation.isSuccess && <div className="success-notice" role="status"><span><Check size={15} /> Settings saved.</span></div>}
      {mutation.error && <div className="attendance-error" role="alert"><AlertCircle size={17} />{mutation.error instanceof ApiError ? mutation.error.message : 'Settings could not be saved.'}</div>}

      <form className="settings-form" onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
        <section className="settings-section"><header><span><Mail size={19} /></span><div><h2>Payroll email</h2><p>Default recipient and message. Everything can still be reviewed before sending.</p></div></header><div className="settings-section__fields">
          <div className="field"><label htmlFor="salon-name">Salon name</label><input id="salon-name" disabled={readOnly} {...register('salonName')} />{errors.salonName && <p className="field__error">{errors.salonName.message}</p>}</div>
          <div className="field"><label htmlFor="accountant-email">Accountant email</label><input id="accountant-email" type="email" disabled={readOnly} placeholder="accounts@example.com" {...register('accountantEmail')} />{errors.accountantEmail && <p className="field__error">{errors.accountantEmail.message}</p>}</div>
          <div className="field settings-field--wide"><div className="field__label-row"><label htmlFor="cc-emails">Default CC</label><span>Separate multiple emails with commas</span></div><input id="cc-emails" disabled={readOnly} placeholder="manager@example.com" {...register('ccEmails')} />{errors.ccEmails && <p className="field__error">{errors.ccEmails.message}</p>}</div>
          <div className="field settings-field--wide"><label htmlFor="subject-template">Subject template</label><input id="subject-template" disabled={readOnly} {...register('emailSubjectTemplate')} />{errors.emailSubjectTemplate && <p className="field__error">{errors.emailSubjectTemplate.message}</p>}</div>
          <div className="field settings-field--wide"><label htmlFor="body-template">Message template</label><textarea id="body-template" rows={8} disabled={readOnly} {...register('emailBodyTemplate')} />{errors.emailBodyTemplate && <p className="field__error">{errors.emailBodyTemplate.message}</p>}</div>
          <div className="template-help settings-field--wide"><ShieldCheck size={17} /><p>Available placeholders: <code>{'{weekStart}'}</code>, <code>{'{weekEnding}'}</code> and <code>{'{version}'}</code>. SMTP credentials are never stored here.</p></div>
        </div></section>
        {!readOnly && <div className="settings-actions"><p>{isDirty ? 'You have unsaved changes.' : 'All settings are up to date.'}</p><button className="primary-button" type="submit" disabled={!isDirty || mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save settings'}</button></div>}
      </form>
    </main>
  );
}
