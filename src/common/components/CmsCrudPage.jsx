import { useDebouncedValue } from '../utils/useDebouncedValue.js';
import { LIMITS, checkAll, limitSearch, validateSearch, validateText, validateNumber, validateOption, validateBoolean, validateSlug } from '../utils/validation.js';
import { safeUrl } from '../utils/sanitize.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Eye, Pencil, Trash2, Check, Globe, ExternalLink } from 'lucide-react';
import { DataTable } from './DataTable.jsx';
import { Modal } from './Modal.jsx';
import { AdminPageShell } from '../../modules/admin-dashboard/AdminPageShell.jsx';
import { HtmlPreview } from './PreviewPanel.jsx';
import { RichTextEditor } from './RichTextEditor.jsx';
import { StatusBadge } from './StatusBadge.jsx';

const fieldMaxLength = (field) => field.maxLength
  ?? (field.type === 'richtext' ? LIMITS.cmsHtml : field.type === 'textarea' ? LIMITS.note : LIMITS.title);

function validateField(field, value) {
  const { label, required = false } = field;
  if (field.type === 'checkbox') return validateBoolean(value, label);
  if (field.type === 'select') return validateOption(value, field.options, label, { required });
  if (field.type === 'number') {
    return validateNumber(value, label, { min: field.min ?? 0, max: field.max ?? 100000, required });
  }
  if (field.slug) return validateSlug(value, label, { required });
  return validateText(value, label, { max: fieldMaxLength(field), required });
}

export function CmsCrudPage({
  title,
  description,
  sectionTitle,
  addLabel = 'Add New',
  api,
  columns,
  formFields,
  renderPreview,
  previewType = 'html',
  emptyForm = {},
  renderCard,
  inlineEditor = null,
  publicPath = null,
}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, applyQuery] = useDebouncedValue(search);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const editorRef = useRef(null);
  const initialForm = useRef('');
  const activeRef = useRef(false);

  const setActive = (value) => {
    activeRef.current = value;
    setModalOpen(value);
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list({ page, limit: 10, search: query });
      setItems(res.data || []);
      setMeta(res.meta);
      if (inlineEditor && !activeRef.current && res.data?.length) {
        const first = res.data[0];
        setEditing(first);
        setForm({ ...first });
        initialForm.current = JSON.stringify(first);
        activeRef.current = true;
        setModalOpen(true);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, page, query, inlineEditor]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const isDirty = () => inlineEditor && activeRef.current && JSON.stringify(form) !== initialForm.current;
  const confirmDiscard = () => !isDirty() || confirm('Discard unsaved changes?');

  const scrollToEditor = () => {
    if (!inlineEditor) return;
    requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const openCreate = () => {
    if (!confirmDiscard()) return;
    setEditing(null);
    setForm(emptyForm);
    initialForm.current = JSON.stringify(emptyForm);
    setActive(true);
    scrollToEditor();
  };

  const openEdit = (row) => {
    if (inlineEditor && editing?._id === row._id && modalOpen) {
      scrollToEditor();
      return;
    }
    if (!confirmDiscard()) return;
    setEditing(row);
    setForm({ ...row });
    initialForm.current = JSON.stringify(row);
    setActive(true);
    scrollToEditor();
  };

  const closeModal = () => {
    setActive(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const cancelEdit = () => {
    if (inlineEditor && editing) {
      setForm({ ...editing });
      initialForm.current = JSON.stringify(editing);
      return;
    }
    closeModal();
  };

  const handleSave = async (publish = false) => {
    if (saving) return;
    if (!checkAll(formFields.map((field) => validateField(field, form[field.name])))) return;
    setSaving(true);
    try {
      const payload = publish === true ? { ...form, status: 'published' } : form;
      if (editing) {
        await api.update(editing._id, payload);
        toast.success('Updated');
      } else {
        await api.create(payload);
        toast.success('Created');
      }
      if (inlineEditor && editing) {
        setEditing(payload);
        setForm(payload);
        initialForm.current = JSON.stringify(payload);
      } else {
        closeModal();
      }
      fetchItems();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!confirm('Delete this item?')) return;
    try {
      await api.remove(row._id);
      toast.success('Deleted');
      if (inlineEditor && editing?._id === row._id) closeModal();
      if (items.length === 1 && page > 1) setPage(page - 1);
      else fetchItems();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openPreview = (row) => {
    if (row) {
      if (inlineEditor) {
        setPreviewOverride(row);
      } else {
        setForm({ ...row });
      }
    } else {
      setPreviewOverride(null);
    }
    setPreviewOpen(true);
  };

  const [previewOverride, setPreviewOverride] = useState(null);
  const previewForm = previewOverride || form;

  const previewContent = renderPreview
    ? renderPreview(previewForm)
    : previewType === 'html'
      ? <HtmlPreview html={previewForm.content} />
      : <pre className="admin-preview-json">{JSON.stringify(previewForm, null, 2)}</pre>;

  const rowActions = (row) => (
    <div className="admin-table-actions" onClick={(e) => e.stopPropagation()}>
      <button type="button" className="btn-icon admin-action-view" onClick={() => openPreview(row)} title="Preview" aria-label="Preview">
        <Eye size={14} />
      </button>
      <button type="button" className="btn-icon admin-action-edit" onClick={() => openEdit(row)} title="Edit" aria-label="Edit">
        <Pencil size={14} />
      </button>
      <button type="button" className="btn-danger" onClick={() => handleDelete(row)} title="Delete" aria-label="Delete">
        <Trash2 size={14} />
      </button>
    </div>
  );

  const actionCol = {
    key: 'actions',
    label: 'Actions',
    render: rowActions,
  };

  const filters = (
    <div className="users-filters-grid users-filters-grid--search">
      <div className="users-filters-grid__search">
        <label htmlFor={`${title}-search`}>Search</label>
        <input
          id={`${title}-search`}
          placeholder="Search..."
          maxLength={LIMITS.search}
          value={search}
          onChange={(e) => { setSearch(limitSearch(e.target.value)); setPage(1); }}
          onKeyDown={(e) => e.key === 'Enter' && checkAll(validateSearch(search)) && (page === 1 && query === search ? fetchItems() : (setPage(1), applyQuery()))}
        />
      </div>
      <div className="users-filters-grid__action">
        <button type="button" className="btn-primary" onClick={() => { if (!checkAll(validateSearch(search))) return; (page === 1 && query === search ? fetchItems() : (setPage(1), applyQuery())); }}>
          Apply
        </button>
      </div>
    </div>
  );

  const renderField = (field) => (
    <div key={field.name} className={`admin-form__field admin-form__field--${field.type || 'text'}`}>
      {field.type === 'checkbox' ? (
        <label className="admin-checkbox" htmlFor={`cms-${field.name}`}>
          <input
            id={`cms-${field.name}`}
            type="checkbox"
            checked={Boolean(form[field.name])}
            onChange={(e) => setForm((prev) => ({ ...prev, [field.name]: e.target.checked }))}
          />
          {field.label}
        </label>
      ) : (
        <>
          <label htmlFor={`cms-${field.name}`}>{field.label}</label>
          {field.type === 'richtext' ? (
            <RichTextEditor
              key={editing?._id || 'new'}
              value={form[field.name] || ''}
              onChange={(html) => setForm((prev) => ({ ...prev, [field.name]: html }))}
              minHeight={(field.rows || 12) * 22}
              maxLength={fieldMaxLength(field)}
            />
          ) : field.type === 'textarea' ? (
            <textarea
              id={`cms-${field.name}`}
              rows={field.rows || 6}
              maxLength={fieldMaxLength(field)}
              required={field.required}
              value={form[field.name] || ''}
              onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
            />
          ) : field.type === 'select' ? (
            <select
              id={`cms-${field.name}`}
              required={field.required}
              value={form[field.name] || ''}
              onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
            >
              {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <input
              id={`cms-${field.name}`}
              type={field.type || 'text'}
              required={field.required}
              {...(field.slug ? { pattern: '[A-Za-z0-9_\\-]*' } : {})}
              {...(field.type === 'number'
                ? { min: field.min ?? 0, max: field.max ?? 100000 }
                : { maxLength: fieldMaxLength(field) })}
              value={form[field.name] || ''}
              onChange={(e) => setForm({
                ...form,
                [field.name]: field.type === 'number' ? +e.target.value : e.target.value,
              })}
            />
          )}
        </>
      )}
    </div>
  );

  const editorActions = (
    <div className="admin-form__actions">
      <button type="button" className="btn-secondary" onClick={() => openPreview()}>
        <Eye size={14} />
        Preview
      </button>
      <div className="admin-form__spacer" />
      <button type="button" className="btn-secondary" onClick={cancelEdit}>Cancel</button>
      <button type="button" className="btn-primary" onClick={() => handleSave()} disabled={saving}>
        {saving ? 'Saving...' : inlineEditor === 'email' ? 'Save Template' : 'Save'}
      </button>
    </div>
  );

  const richFields = formFields.filter((f) => f.type === 'richtext');
  const otherFields = formFields.filter((f) => f.type !== 'richtext');

  const livePreview = renderPreview ? renderPreview(form) : <HtmlPreview html={form.content} />;

  return (
    <div className="admin-page-root">
      <AdminPageShell
        title={title}
        description={description}
        eyebrow={inlineEditor === 'email' ? 'GymWeek Admin' : 'Website & Content'}
        sectionTitle={sectionTitle}
        variant={renderCard ? 'cards' : 'panel'}
        actions={(
          <>
            {inlineEditor === 'legal' && modalOpen ? (
              <>
                <button type="button" className="btn-secondary admin-hero-secondary" onClick={() => openPreview()}>
                  <Eye size={16} /> Preview
                </button>
                <button type="button" className="btn-primary admin-hero-primary" onClick={() => handleSave(true)} disabled={saving}>
                  <Check size={16} /> {saving ? 'Saving...' : 'Save & Publish'}
                </button>
                <button type="button" className="btn-secondary admin-hero-secondary" onClick={openCreate}>
                  <Plus size={16} /> {addLabel}
                </button>
              </>
            ) : (
              <button type="button" className="btn-primary" onClick={openCreate}>
                <Plus size={16} />
                {addLabel}
              </button>
            )}
          </>
        )}
        filters={filters}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
      >
        {renderCard ? (
          items.length ? (
            <div className="admin-content-grid">
              {items.map((row, i) => (
                <article className={`card admin-content-card admin-content-card--${i % 4}`} key={row._id || i}>
                  {renderCard(row, rowActions(row))}
                </article>
              ))}
            </div>
          ) : <div className="data-table-empty">No records found</div>
        ) : (
          <DataTable columns={[...columns, actionCol]} data={items} onRowClick={openEdit} compact />
        )}
      </AdminPageShell>

      {inlineEditor ? (
        modalOpen && (
          <div className="admin-document-editor" ref={editorRef}>
            {inlineEditor === 'legal' ? (
              <>
                <div className="admin-grid-2">
                  <section className="card">
                    <div className="admin-card-head">
                      <h2>Document settings</h2>
                      {!editing && <span className="admin-tag">New document</span>}
                    </div>
                    <div className="admin-form">{otherFields.map(renderField)}</div>
                  </section>
                  <section className="card">
                    <div className="admin-card-head"><h2>Publishing</h2></div>
                    <div className="admin-publishing-row">
                      <span className="admin-iconbox"><Globe size={18} /></span>
                      <div className="admin-person__text">
                        <strong>{publicPath}</strong>
                        <small>Public website page</small>
                      </div>
                      <StatusBadge status={editing?.status || 'draft'} />
                    </div>
                    <p className="admin-muted admin-publishing-text">
                      Review your changes in the preview before publishing them to the website.
                    </p>
                    {publicPath && (
                      <a className="btn-secondary" href={safeUrl(publicPath) || undefined} target="_blank" rel="noreferrer">
                        <ExternalLink size={14} /> View public page
                      </a>
                    )}
                  </section>
                </div>
                <div className="admin-grid-2">
                  <section className="card">
                    <div className="admin-card-head"><h2>Edit content</h2></div>
                    <div className="admin-form">{richFields.map(renderField)}</div>
                  </section>
                  <section className="card">
                    <div className="admin-card-head">
                      <h2>Page preview</h2>
                      {publicPath && <span className="admin-tag admin-tag--gray">{publicPath}</span>}
                    </div>
                    <div className="admin-paper">
                      <small>GYMWEEK{form.version ? ` · VERSION ${form.version}` : ''}</small>
                      <h2>{form.title || title}</h2>
                      <HtmlPreview html={form.content} />
                    </div>
                  </section>
                </div>
                <div className="card admin-document-editor__save">{editorActions}</div>
              </>
            ) : (
              <div className="admin-grid-2">
                <section className="card">
                  <div className="admin-card-head"><h2>{editing ? 'Edit template' : 'Create template'}</h2></div>
                  <div className="admin-form admin-form--email">{formFields.map(renderField)}</div>
                  {editorActions}
                </section>
                <section className="card">
                  <div className="admin-card-head"><h2>Email preview</h2></div>
                  <div className="admin-paper">
                    <small>GYMWEEK</small>
                    <h2>{(form.subject || 'Email subject').replace(/\{\{name\}\}/g, 'Alex')}</h2>
                    {livePreview}
                  </div>
                </section>
              </div>
            )}
          </div>
        )
      ) : (
        <Modal
          open={modalOpen}
          onClose={closeModal}
          title={editing ? `Edit — ${title}` : `Create — ${title}`}
          size="lg"
          backdrop="blue"
        >
          <div className="admin-form">
            {formFields.map(renderField)}
          </div>
          {editorActions}
        </Modal>
      )}

      <Modal
        open={previewOpen}
        onClose={() => { setPreviewOpen(false); setPreviewOverride(null); }}
        title={`${title} Preview`}
        size="xl"
        backdrop="blue"
      >
        <p className="admin-preview-hint">Live preview of the current content.</p>
        <div className="cms-preview-modal__frame cms-preview-modal__frame--document">
          {previewContent}
        </div>
      </Modal>
    </div>
  );
}

export { StatusBadge };
