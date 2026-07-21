import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BriefcaseBusiness, ChevronRight, Plus, Search, SlidersHorizontal, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, staffApi, type StaffFilters } from '../../lib/api';
import type { StaffInput, StaffMember } from '../../types';
import { StaffFormPanel } from './StaffFormPanel';

function displayPaymentType(value: StaffMember['paymentType']) { return value === 'SELF_EMPLOYED' ? 'Self-employed' : 'PAYE'; }
function formatDate(value: string) { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`)); }

export function StaffPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState<StaffFilters>({ search: '', status: 'active', paymentType: 'all' });
  const [selected, setSelected] = useState<StaffMember | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setFilters((current) => ({ ...current, search: searchInput.trim() })), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const query = useQuery({ queryKey: ['staff', filters], queryFn: () => staffApi.list(filters) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['staff'] });
  const mutation = useMutation({
    mutationFn: ({ member, input }: { member: StaffMember | null; input: StaffInput }) => member ? staffApi.update(member.id, input) : staffApi.create(input),
    onSuccess: ({ staffMember }, variables) => { void refresh(); setDrawerOpen(false); setNotice(variables.member ? `${staffMember.fullName} was updated.` : `${staffMember.fullName} was added to the team.`); },
  });
  const statusMutation = useMutation({
    mutationFn: (member: StaffMember) => member.isActive ? staffApi.deactivate(member.id) : staffApi.reactivate(member.id),
    onSuccess: ({ staffMember }) => { void refresh(); setDrawerOpen(false); setNotice(`${staffMember.fullName} is now ${staffMember.isActive ? 'active' : 'inactive'}.`); },
  });

  function openCreate() { mutation.reset(); statusMutation.reset(); setSelected(null); setDrawerOpen(true); }
  function openEdit(member: StaffMember) { mutation.reset(); statusMutation.reset(); setSelected(member); setDrawerOpen(true); }
  const mutationError = mutation.error instanceof ApiError ? mutation.error.message : mutation.error ? 'Could not save this staff member. Please try again.' : statusMutation.error ? 'Could not update this staff member. Please try again.' : null;

  return (
    <main className="page staff-page">
      <header className="page-heading staff-page__heading">
        <div><p className="eyebrow">TEAM DIRECTORY</p><h1>Staff</h1><p>Manage who appears in weekly attendance while preserving previous records.</p></div>
        <button className="primary-button primary-button--heading" type="button" onClick={openCreate}><Plus size={18} /> Add staff member</button>
      </header>
      {notice && <div className="success-notice" role="status"><span>{notice}</span><button onClick={() => setNotice(null)} aria-label="Dismiss notification">×</button></div>}
      <section className="staff-toolbar" aria-label="Staff filters">
        <label className="search-field"><Search size={18} /><span className="sr-only">Search staff</span><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by name or role" /></label>
        <div className="staff-toolbar__filters"><SlidersHorizontal size={17} aria-hidden="true" /><select aria-label="Filter by status" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value as StaffFilters['status'] }))}><option value="active">Active staff</option><option value="inactive">Inactive staff</option><option value="all">All staff</option></select><select aria-label="Filter by payment type" value={filters.paymentType} onChange={(event) => setFilters((current) => ({ ...current, paymentType: event.target.value as StaffFilters['paymentType'] }))}><option value="all">All payment types</option><option value="PAYE">PAYE</option><option value="SELF_EMPLOYED">Self-employed</option></select></div>
      </section>

      <section className="staff-list" aria-live="polite">
        <div className="staff-list__meta"><p>{query.isLoading ? 'Loading staff…' : `${query.data?.total ?? 0} ${query.data?.total === 1 ? 'person' : 'people'}`}</p></div>
        {query.isError ? (
          <div className="staff-empty"><UserRound size={31} /><h2>We couldn’t load the team</h2><p>Check the backend connection and try again.</p><button className="secondary-button" onClick={() => void query.refetch()}>Try again</button></div>
        ) : query.isLoading ? (
          <div className="staff-skeleton" aria-hidden="true">{[1,2,3].map((item) => <span key={item} />)}</div>
        ) : query.data?.staff.length === 0 ? (
          <div className="staff-empty"><UserRound size={31} /><h2>{filters.search || filters.paymentType !== 'all' || filters.status !== 'active' ? 'No staff match these filters' : 'Build your team list'}</h2><p>{filters.search || filters.paymentType !== 'all' || filters.status !== 'active' ? 'Try changing or clearing the filters.' : 'Add the first staff member to prepare weekly attendance.'}</p>{!filters.search && filters.paymentType === 'all' && filters.status === 'active' && <button className="primary-button" onClick={openCreate}><Plus size={17} /> Add first staff member</button>}</div>
        ) : (
          <div className="staff-table">
            <div className="staff-table__head"><span>Staff member</span><span>Payment type</span><span>Start date</span><span>Status</span><span /></div>
            {query.data?.staff.map((member) => (
              <button className="staff-row" type="button" onClick={() => openEdit(member)} key={member.id}>
                <span className="staff-row__person"><i>{member.fullName.charAt(0).toUpperCase()}</i><span><strong>{member.fullName}</strong><small><BriefcaseBusiness size={13} />{member.roleTitle}</small></span></span>
                <span><em className="payment-badge">{displayPaymentType(member.paymentType)}</em></span>
                <span className="staff-row__date">{formatDate(member.startDate)}</span>
                <span><em className={`status-badge${member.isActive ? '' : ' status-badge--inactive'}`}><i />{member.isActive ? 'Active' : 'Inactive'}</em></span>
                <span className="staff-row__arrow"><ChevronRight size={18} /></span>
              </button>
            ))}
          </div>
        )}
      </section>
      <StaffFormPanel member={selected} isOpen={drawerOpen} isSaving={mutation.isPending} actionPending={statusMutation.isPending} serverError={mutationError} onClose={() => setDrawerOpen(false)} onSave={(input) => mutation.mutate({ member: selected, input })} onDeactivate={(member) => statusMutation.mutate(member)} onReactivate={(member) => statusMutation.mutate(member)} />
    </main>
  );
}

