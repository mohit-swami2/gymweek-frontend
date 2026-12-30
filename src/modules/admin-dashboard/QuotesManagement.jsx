import { useDebouncedValue } from '../../common/utils/useDebouncedValue.js';
import { LIMITS, checkAll, limitSearch, validateText, validateOption, validateBoolean } from '../../common/utils/validation.js';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Quote } from 'lucide-react';
import { adminApi } from '../../common/api/client.js';
import { Modal } from '../../common/components/Modal.jsx';
import { AdminPageShell } from './AdminPageShell.jsx';
import { StatusBadge } from '../../common/components/StatusBadge.jsx';
import './quotes.css';

const CATEGORIES = ['motivation', 'discipline', 'strength', 'recovery', 'general'];
const EMPTY_FORM = { text: '', author: '', category: 'motivation', isActive: true };

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export function QuotesManagement() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, applyQuery] = useDebouncedValue(search);
  const [category, setCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchQuotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder,
        activeOnly: 'false',
        search: query || undefined,
        category: category || undefined,
        isActive: statusFilter === 'active' ? 'true' : statusFilter === 'inactive' ? 'false' : undefined,
      };
      const res = await adminApi.get('/quotes', { params });
      setItems(res.data || []);
      setMeta(res.meta || {});
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, query, category, statusFilter, sortOrder]);

  useEffect(() => { fetchQuotes(); }, [fetchQuotes]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      text: row.text,
      author: row.author || '',
      category: row.category || 'motivation',
      isActive: row.isActive !== false,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async () => {
    if (!checkAll(
      validateText(form.text, 'Quote text', { max: LIMITS.quote, required: true }),
      validateText(form.author, 'Author', { max: LIMITS.author }),
      validateOption(form.category, [...CATEGORIES, editing?.category], 'Category'),
      validateBoolean(form.isActive, 'Active'),
    )) return;
    setSaving(true);
    try {
      if (editing) {
        await adminApi.patch(`/quotes/${editing._id}`, form);
        toast.success('Quote updated');
      } else {
        await adminApi.post('/quotes', form);
        toast.success('Quote created');
      }
      closeModal();
      fetchQuotes();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row, e) => {
    e?.stopPropagation?.();
    if (!confirm('Delete this quote?')) return;
    try {
      await adminApi.delete(`/quotes/${row._id}`);
      toast.success('Quote deleted');
      fetchQuotes();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="admin-page-root">
      <AdminPageShell
        title="Motivational Quotes"
        description="Manage the words that encourage members on workout sheets and check-ins."
        sectionTitle="Quote library"
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        actions={(
          <button type="button" className="btn-primary quotes-page__create" onClick={openCreate}>
            <Plus size={16} /> Add Quote
          </button>
        )}
        filters={(
          <div className="quotes-filters">
            <label className="admin-filter-field">
              <span>Search</span>
              <input
                type="search"
                placeholder="Search quotes or authors…"
                maxLength={LIMITS.search}
                value={search}
                onChange={(e) => { setSearch(limitSearch(e.target.value)); setPage(1); }}
              />
            </label>
            <label className="admin-filter-field">
              <span>Category</span>
              <select value={category} onChange={(e) => { if (!checkAll(validateOption(e.target.value, CATEGORIES, 'Filter', { required: false }))) return; setCategory(e.target.value); setPage(1); }}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="admin-filter-field">
              <span>Status</span>
              <select value={statusFilter} onChange={(e) => { if (!checkAll(validateOption(e.target.value, ['active', 'inactive'], 'Filter', { required: false }))) return; setStatusFilter(e.target.value); setPage(1); }}>
                <option value="">All status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            <label className="admin-filter-field">
              <span>Sort</span>
              <select value={sortOrder} onChange={(e) => { if (!checkAll(validateOption(e.target.value, ['asc', 'desc'], 'Filter', { required: false }))) return; setSortOrder(e.target.value); setPage(1); }}>
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </label>
          </div>
        )}
      >
        <p className="quotes-page__hint">
          Used on workout sheets, check-ins, and exports. {meta.total ?? 0} quotes in library.
        </p>
        {items.length ? (
          <div className="admin-content-grid">
            {items.map((row, i) => (
              <article key={row._id} className={`card admin-content-card admin-content-card--${i % 4}`}>
                <div className="admin-content-card__top">
                  <span className="admin-iconbox"><Quote size={18} aria-hidden /></span>
                  <StatusBadge status={row.isActive ? 'active' : 'inactive'} />
                </div>
                <blockquote className="admin-quote-card__text">&ldquo;{row.text}&rdquo;</blockquote>
                <div className="admin-content-card__bottom">
                  <div>
                    <strong>{row.author || 'Unknown'}</strong>
                    <small className="admin-content-card__date">Added {formatDate(row.createdAt)}</small>
                    <span className="quotes-table__cat">{row.category}</span>
                  </div>
                  <div className="admin-table-actions">
                    <button type="button" className="btn-icon admin-action-edit" title="Edit quote" aria-label="Edit quote" onClick={() => openEdit(row)}>
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="btn-danger" title="Delete quote" aria-label="Delete quote" onClick={(e) => handleDelete(row, e)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <div className="data-table-empty">No quotes match your filters</div>}
      </AdminPageShell>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit Quote' : 'Add Quote'}
        size="md"
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={closeModal}>Cancel</button>
            <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Quote'}
            </button>
          </>
        )}
      >
        <div className="quotes-form">
          <label>
            Quote
            <textarea
              rows={4}
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              placeholder="Discipline beats motivation."
              maxLength={LIMITS.quote}
              required
            />
          </label>
          <label>
            Author
            <input
              type="text"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              placeholder="Unknown"
              maxLength={LIMITS.author}
            />
          </label>
          <label>
            Category
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="quotes-form__toggle">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active — visible on sheets and check-ins
          </label>
        </div>
      </Modal>
    </div>
  );
}
