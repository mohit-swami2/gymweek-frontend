import { useDebouncedValue } from '../../common/utils/useDebouncedValue.js';
import { LIMITS, checkAll, limitSearch, validateText, validateOption } from '../../common/utils/validation.js';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { RefreshCw, Eye, Trash2, Mail, MessageSquare, Clock, CheckCircle2, Check } from 'lucide-react';
import { adminApi } from '../../common/api/client.js';
import { DataTable } from '../../common/components/DataTable.jsx';
import { AdminPageShell } from './AdminPageShell.jsx';
import { StatusBadge } from '../../common/components/StatusBadge.jsx';
import { AdminPerson, AdminStats, formatAdminDate } from './AdminUI.jsx';

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'fulfilled', label: 'Fulfilled' },
];

const STATUS_VALUES = STATUS_OPTIONS.map((s) => s.value);
const NOTES_MAX = 5000;

export function ContactsManagement() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('pending');
  const [counts, setCounts] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [query, applyQuery] = useDebouncedValue(search);
  const [saving, setSaving] = useState(false);
  const detailRef = useRef(null);
  const requestRef = useRef(0);

  const fetchContacts = async () => {
    const request = ++requestRef.current;
    setLoading(true);
    try {
      const res = await adminApi.get('/contacts', {
        params: { page, limit: 10, search: query || undefined, status: statusFilter || undefined, includeCounts: 'true' },
      });
      if (request !== requestRef.current) return;
      setItems(res.data || []);
      setMeta(res.meta);
      if (res.meta.counts) setCounts(res.meta.counts);
    } catch (err) {
      if (request === requestRef.current) toast.error(err.message);
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  };

  useEffect(() => { fetchContacts(); }, [page, query, statusFilter]);

  useEffect(() => {
    if (selected?._id) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected?._id]);

  const openDetail = (row) => {
    setSelected(row);
    setNotes(row.adminNotes || '');
    setStatus(row.status);
  };

  const closeDetail = () => {
    setSelected(null);
  };

  const handleSave = async () => {
    if (!selected || saving) return;
    if (!checkAll(validateOption(status, STATUS_VALUES, 'Status'), validateText(notes, 'Admin notes', { max: NOTES_MAX }))) return;
    setSaving(true);
    try {
      await adminApi.patch(`/contacts/${selected._id}`, { status, adminNotes: notes });
      toast.success('Contact updated');
      closeDetail();
      fetchContacts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this inquiry?')) return;
    try {
      await adminApi.delete(`/contacts/${id}`);
      toast.success('Deleted');
      if (selected?._id === id) closeDetail();
      if (items.length === 1 && page > 1) setPage(page - 1);
      else fetchContacts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="admin-page-root">
      <AdminPageShell
        title="Contact Inquiries"
        description="Read messages from your community and keep track of every conversation."
        sectionTitle="Inbox"
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        actions={(
          <button type="button" className="btn-secondary" onClick={fetchContacts} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
        )}
        summary={counts && (
          <AdminStats items={[
            { label: 'Total inquiries', value: counts.total, description: 'All messages', icon: Mail },
            { label: 'New', value: counts.pending, description: 'Awaiting review', icon: MessageSquare, color: '#b69cff' },
            { label: 'In progress', value: counts.in_progress, description: 'Being handled', icon: Clock, color: '#ffab66' },
            { label: 'Resolved', value: counts.fulfilled, description: 'Closed conversations', icon: CheckCircle2, color: '#65c8ff' },
          ]} />
        )}
        filters={(
          <div className="users-filters-grid users-filters-grid--contacts">
            <div className="users-filters-grid__search">
              <label htmlFor="contacts-search">Search</label>
              <input id="contacts-search" placeholder="Name, email, or message..." value={search} maxLength={LIMITS.search}
                onChange={(e) => { setSearch(limitSearch(e.target.value)); setPage(1); }} />
            </div>
            <div>
              <label htmlFor="contacts-filter-status">Status</label>
              <select id="contacts-filter-status" value={statusFilter}
                onChange={(e) => { if (!checkAll(validateOption(e.target.value, STATUS_VALUES, 'Filter', { required: false }))) return; setStatusFilter(e.target.value); setPage(1); }}>
                <option value="">All status</option>
                {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
        )}
      >
        <DataTable
          compact
          columns={[
            { key: 'name', label: 'Name', render: (r) => <AdminPerson name={r.name} subtitle={r.email} /> },
            {
              key: 'subject',
              label: 'Subject',
              render: (r) => <span className="admin-message-excerpt">{r.subject || r.message || '—'}</span>,
            },
            { key: 'createdAt', label: 'Date', render: (r) => formatAdminDate(r.createdAt) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              render: (r) => (
                <div className="admin-table-actions" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn-icon admin-action-view" title="View inquiry" aria-label="View inquiry" onClick={() => openDetail(r)}>
                    <Eye size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    title="Delete inquiry"
                    aria-label="Delete inquiry"
                    onClick={(e) => { e.stopPropagation(); handleDelete(r._id); }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
          data={items}
          onRowClick={openDetail}
        />
      </AdminPageShell>

      {selected && (
        <section ref={detailRef} className="card admin-contact-detail" aria-label="Contact inquiry">
          <div className="admin-card-head"><h2>Contact inquiry</h2><StatusBadge status={selected.status} /></div>
          <div className="admin-contact-detail__grid">
            <div className="admin-contact-detail__message">
              <AdminPerson name={selected.name} subtitle={selected.email} />
              {selected.subject && <h3>{selected.subject}</h3>}
              <p>{selected.message}</p>
              <small>{formatAdminDate(selected.createdAt)}</small>
            </div>
            <div>
              <div className="admin-form">
                <div className="admin-form__field">
                  <label htmlFor="contact-status">Status</label>
                  <select id="contact-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                    {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="admin-form__field">
                  <label htmlFor="contact-notes">Admin notes</label>
                  <textarea id="contact-notes" rows={4} maxLength={NOTES_MAX} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </div>
              <div className="admin-form__actions">
                <button type="button" className="btn-danger" onClick={() => handleDelete(selected._id)}>
                  <Trash2 size={14} /> Delete
                </button>
                <div className="admin-form__spacer" />
                <button type="button" className="btn-secondary" onClick={closeDetail}>Cancel</button>
                <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
                  <Check size={14} /> {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
