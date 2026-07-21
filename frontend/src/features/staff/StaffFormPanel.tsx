import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { StaffInput, StaffMember } from '../../types';
import { staffFormSchema, type StaffFormValues } from './staff.schema';

interface StaffFormPanelProps {
  member: StaffMember | null;
  isOpen: boolean;
  isSaving: boolean;
  actionPending: boolean;
  serverError: string | null;
  onClose: () => void;
  onSave: (input: StaffInput) => void;
  onDeactivate: (member: StaffMember) => void;
  onReactivate: (member: StaffMember) => void;
}

function localIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function StaffFormPanel(props: StaffFormPanelProps) {
  const { member, isOpen, isSaving, actionPending, serverError, onClose, onSave, onDeactivate, onReactivate } = props;
  const [confirmingStatus, setConfirmingStatus] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<StaffFormValues>({
    resolver: zodResolver(staffFormSchema),
    defaultValues: { fullName: '', roleTitle: '', paymentType: 'PAYE', startDate: localIsoDate(), endDate: '', adminNotes: '' },
  });

  useEffect(() => {
    reset(member ? {
      fullName: member.fullName,
      roleTitle: member.roleTitle,
      paymentType: member.paymentType,
      startDate: member.startDate,
      endDate: member.endDate ?? '',
      adminNotes: member.adminNotes,
    } : { fullName: '', roleTitle: '', paymentType: 'PAYE', startDate: localIsoDate(), endDate: '', adminNotes: '' });
    setConfirmingStatus(false);
  }, [member, isOpen, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  function submit(values: StaffFormValues) {
    onSave({
      fullName: values.fullName,
      roleTitle: values.roleTitle,
      paymentType: values.paymentType,
      startDate: values.startDate,
      ...(values.endDate ? { endDate: values.endDate } : {}),
      ...(values.adminNotes ? { adminNotes: values.adminNotes } : {}),
    });
  }

  return (
    <>
      {isOpen && <button className="drawer-backdrop" aria-label="Close staff form" onClick={onClose} />}
      <aside className={`staff-drawer${isOpen ? ' staff-drawer--open' : ''}`} aria-hidden={!isOpen} inert={!isOpen} role="dialog" aria-modal="true" aria-labelledby="staff-drawer-title">
        <header className="staff-drawer__header">
          <div><p className="eyebrow">{member ? 'STAFF PROFILE' : 'NEW STAFF MEMBER'}</p><h2 id="staff-drawer-title">{member ? 'Edit details' : 'Add to the team'}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={21} /></button>
        </header>
        <form className="staff-form" onSubmit={handleSubmit(submit)} noValidate>
          {serverError && <div className="form-alert" role="alert">{serverError}</div>}
          <div className="field"><label htmlFor="staff-name">Full name</label><input id="staff-name" autoFocus placeholder="e.g. Alex Morgan" aria-invalid={Boolean(errors.fullName)} {...register('fullName')} />{errors.fullName && <p className="field__error">{errors.fullName.message}</p>}</div>
          <div className="field"><label htmlFor="staff-role">Role</label><input id="staff-role" placeholder="e.g. Senior Stylist" aria-invalid={Boolean(errors.roleTitle)} {...register('roleTitle')} />{errors.roleTitle && <p className="field__error">{errors.roleTitle.message}</p>}</div>
          <fieldset className="segmented-field"><legend>Payment type</legend><label><input type="radio" value="PAYE" {...register('paymentType')} /><span>PAYE</span></label><label><input type="radio" value="SELF_EMPLOYED" {...register('paymentType')} /><span>Self-employed</span></label></fieldset>
          <div className="staff-form__dates">
            <div className="field"><label htmlFor="start-date">Start date</label><input id="start-date" type="date" aria-invalid={Boolean(errors.startDate)} {...register('startDate')} />{errors.startDate && <p className="field__error">{errors.startDate.message}</p>}</div>
            <div className="field"><label htmlFor="end-date">End date <span>(optional)</span></label><input id="end-date" type="date" aria-invalid={Boolean(errors.endDate)} {...register('endDate')} />{errors.endDate && <p className="field__error">{errors.endDate.message}</p>}</div>
          </div>
          <div className="field"><div className="field__label-row"><label htmlFor="staff-notes">Administrative notes</label><span>Not shown in payroll</span></div><textarea id="staff-notes" rows={4} placeholder="Optional internal context" {...register('adminNotes')} />{errors.adminNotes && <p className="field__error">{errors.adminNotes.message}</p>}</div>
          <div className="staff-form__footer">
            {member && (
              <div className="staff-status-action">
                {confirmingStatus ? (
                  <div className="status-confirm"><p>{member.isActive ? 'Deactivate this staff member?' : 'Return this staff member to the active list?'}</p><div><button type="button" onClick={() => setConfirmingStatus(false)}>Cancel</button><button type="button" disabled={actionPending} onClick={() => member.isActive ? onDeactivate(member) : onReactivate(member)}>{actionPending ? 'Updating…' : 'Confirm'}</button></div></div>
                ) : (
                  <button className="staff-status-button" type="button" onClick={() => setConfirmingStatus(true)}>{member.isActive ? <Archive size={17} /> : <RotateCcw size={17} />}{member.isActive ? 'Deactivate staff member' : 'Reactivate staff member'}</button>
                )}
              </div>
            )}
            <div className="staff-form__primary-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={isSaving}>{isSaving ? 'Saving…' : member ? 'Save changes' : 'Add staff member'}</button></div>
          </div>
        </form>
      </aside>
    </>
  );
}
