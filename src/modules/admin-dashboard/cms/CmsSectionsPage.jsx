import { checkAll, validateCmsHtml } from '../../../common/utils/validation.js';
import { safeUrl } from '../../../common/utils/sanitize.js';
import { SkeletonRows } from '../../../common/components/Skeleton.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink, Code2, Layout, Eye, Home, Layers, Star, Mail, Menu, PanelBottom,
  ChevronRight, UserRound, ScrollText, FileText, Check,
} from 'lucide-react';
import { Modal } from '../../../common/components/Modal.jsx';
import { PageHero } from '../../../common/components/PageHero.jsx';
import { toast } from 'sonner';
import { sectionsApi, testimonialsApi } from '../../../common/api/cmsApi.js';
import { CmsSectionEditor, validateSection } from '../../cms/CmsSectionEditor.jsx';
import { SectionPreview } from '../../cms/SectionPreview.jsx';
import {
  CMS_PAGES,
  SECTION_DEFINITIONS,
  sectionFromForm,
  formFromSection,
} from '../../cms/sectionRegistry.js';
import { invalidateCmsCache } from '../../website/hooks/useWebsiteCms.js';
import '../../website/landing.css';

const SECTION_ICONS = {
  hero_section: [Home, 'var(--color-primary)'],
  features: [Layers, '#b69cff'],
  testimonials_section: [Star, '#ffab66'],
  contact_section: [Mail, '#65c8ff'],
  site_navbar: [Menu, 'var(--color-primary)'],
  site_footer: [PanelBottom, '#b69cff'],
};

function sectionIcon(key) {
  if (SECTION_ICONS[key]) return SECTION_ICONS[key];
  if (key.startsWith('auth_')) return [UserRound, '#65c8ff'];
  if (key.startsWith('legal_')) return [ScrollText, '#ffab66'];
  return [FileText, 'var(--color-primary)'];
}

export function CmsSectionsPage() {
  const [items, setItems] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);
  const [form, setForm] = useState(formFromSection(null));
  const [savedForm, setSavedForm] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [pageFilter, setPageFilter] = useState('all');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const selectedRef = useRef(null);
  const editorRef = useRef(null);

  const loadSection = (row) => {
    const next = formFromSection(row);
    selectedRef.current = row.sectionKey;
    setSelectedKey(row.sectionKey);
    setForm(next);
    setSavedForm(JSON.stringify(next));
    setShowJson(false);
  };

  const fetchItems = useCallback(async () => {
    try {
      const res = await sectionsApi.list({ page: 1, limit: 100 });
      const rows = res.data || [];
      setItems(rows);
      if (!selectedRef.current) {
        const first = rows.find((r) => r.sectionKey === 'hero_section')
          || rows.find((r) => !SECTION_DEFINITIONS[r.sectionKey]?.managedElsewhere);
        if (first) loadSection(first);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTestimonials = useCallback(async () => {
    try {
      const res = await testimonialsApi.list({ page: 1, limit: 20, status: 'published' });
      setTestimonials(res.data || []);
    } catch {
      setTestimonials([]);
    }
  }, []);

  useEffect(() => {
    fetchItems();
    fetchTestimonials();
  }, [fetchItems, fetchTestimonials]);

  const normalized = (value) => {
    try {
      return JSON.stringify(sectionFromForm(value));
    } catch {
      return JSON.stringify(value);
    }
  };
  const dirty = Boolean(selectedKey && savedForm && normalized(form) !== normalized(JSON.parse(savedForm)));

  const selectSection = (row) => {
    const def = SECTION_DEFINITIONS[row.sectionKey];
    if (def?.managedElsewhere) return;
    if (row.sectionKey !== selectedKey) {
      if (dirty && !window.confirm('Discard unsaved changes?')) return;
      loadSection(row);
    }
    if (window.matchMedia('(max-width: 900px)').matches) {
      requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  const changeMode = (json) => {
    if (json === showJson) return;
    if (!json && typeof form.content === 'string') {
      try {
        setForm({ ...form, content: JSON.parse(form.content) });
      } catch {
        toast.error('Content must be valid JSON');
        return;
      }
    }
    setShowJson(json);
  };

  const handleSave = async () => {
    if (!selectedKey || saving) return;
    let content = form.content || {};
    if (typeof form.content === 'string') {
      if (!checkAll(validateCmsHtml(form.content, 'Content'))) return;
      try {
        content = JSON.parse(form.content);
      } catch {
        toast.error('Content must be valid JSON');
        return;
      }
    }
    if (!checkAll(validateSection(selectedKey, { ...sectionFromForm(form), content }))) return;
    setSaving(true);
    try {
      let payload = sectionFromForm(form);
      if (typeof form.content === 'string') {
        payload.content = JSON.parse(form.content);
      }
      await sectionsApi.upsertByKey(selectedKey, payload);
      invalidateCmsCache();
      setSavedForm(JSON.stringify(form));
      toast.success('Section saved — changes are live on the website');
      fetchItems();
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const groupedSections = useMemo(() => {
    const map = {};
    CMS_PAGES.forEach((page) => {
      map[page.id] = { ...page, rows: [] };
    });
    items.forEach((item) => {
      const def = SECTION_DEFINITIONS[item.sectionKey];
      const pageId = def?.page || 'other';
      if (!map[pageId]) map[pageId] = { id: pageId, label: 'Other', rows: [] };
      map[pageId].rows.push(item);
    });
    Object.values(map).forEach((page) => {
      const order = page.sections || [];
      page.rows.sort((a, b) => {
        const ai = order.indexOf(a.sectionKey);
        const bi = order.indexOf(b.sectionKey);
        return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      });
    });
    return Object.values(map).filter((p) => p.rows.length > 0 || p.sections?.length);
  }, [items]);

  const filteredPages = pageFilter === 'all'
    ? groupedSections
    : groupedSections.filter((p) => p.id === pageFilter);

  const previewContent = selectedKey ? (
    <SectionPreview sectionKey={selectedKey} form={form} testimonials={testimonials} />
  ) : null;

  return (
    <div className="admin-page-root">
      <div className="admin-page cms-sections-page">
        <PageHero
          eyebrow="Website & Content"
          title="Website Content"
          description="Control all public page text and preview changes before publishing."
          className="admin-page-hero"
          actions={(
            <>
              <button type="button" className="btn-secondary admin-hero-secondary" disabled={!selectedKey} onClick={() => setShowPreviewModal(true)}>
                <Eye size={16} /> Preview
              </button>
              <button type="button" className="btn-primary admin-hero-primary" disabled={!selectedKey || saving} onClick={handleSave}>
                <Check size={16} /> {saving ? 'Saving...' : 'Save & Publish'}
              </button>
            </>
          )}
        />

        <div className="admin-page__body cms-sections-page__body">
          <div className="cms-sections-page__filters">
            <button type="button" className={pageFilter === 'all' ? 'btn-primary' : 'btn-secondary'} onClick={() => setPageFilter('all')}>
              All sections
            </button>
            {CMS_PAGES.filter((p) => !p.managedElsewhere).map((p) => (
              <button key={p.id} type="button" className={pageFilter === p.id ? 'btn-primary' : 'btn-secondary'} onClick={() => setPageFilter(p.id)}>
                {p.label}
              </button>
            ))}
          </div>

          <div className="cms-sections-page__workspace">
            <div className="card cms-sections-page__sidebar">
              <div className="admin-card-head"><h2>Page sections</h2></div>
              {loading && <div role="status" aria-label="Loading sections" aria-busy="true" style={{ width: '100%' }}><SkeletonRows count={3} /></div>}
              {!loading && !items.length && <p className="admin-muted">No website sections found.</p>}
              {filteredPages.filter((p) => !p.managedElsewhere).map((page) => (
                <div key={page.id} className="cms-sections-page__group">
                  <div className="cms-sections-page__sidebar-group">
                    <span>{page.label}</span>
                    {page.path?.startsWith('/') && (
                      <a href={safeUrl(page.path)} target="_blank" rel="noreferrer" className="cms-sections-page__ext" aria-label={`Open ${page.label}`}>
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                  {page.rows.map((row) => {
                    const def = SECTION_DEFINITIONS[row.sectionKey];
                    const [Icon, color] = sectionIcon(row.sectionKey);
                    return (
                      <button
                        key={row.sectionKey}
                        type="button"
                        aria-current={selectedKey === row.sectionKey ? 'true' : undefined}
                        className={`cms-sections-page__sidebar-item${selectedKey === row.sectionKey ? ' cms-sections-page__sidebar-item--active' : ''}`}
                        onClick={() => selectSection(row)}
                      >
                        <span className="admin-iconbox" style={{ '--c': color }}><Icon size={18} /></span>
                        <span className="cms-sections-page__sidebar-copy">
                          <span className="cms-sections-page__sidebar-label">{def?.label || row.sectionKey}</span>
                          <span className="cms-sections-page__sidebar-meta">{row.status || 'draft'}</span>
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    );
                  })}
                  {!loading && !page.rows.length && <p className="admin-muted cms-sections-page__none">No sections available.</p>}
                </div>
              ))}

              {pageFilter === 'all' && (
                <div className="cms-sections-page__group">
                  <div className="cms-sections-page__sidebar-group"><span>More content</span></div>
                  {CMS_PAGES.filter((p) => p.managedElsewhere).flatMap((page) =>
                    Object.entries(page.adminRoutes || {}).map(([key, route]) => (
                      <Link key={route} to={route} className="cms-sections-page__sidebar-item">
                        <span className="admin-iconbox"><FileText size={18} /></span>
                        <span className="cms-sections-page__sidebar-copy">
                          <span className="cms-sections-page__sidebar-label">
                            {key === '_items' ? page.label : SECTION_DEFINITIONS[key]?.label || key}
                          </span>
                          <span className="cms-sections-page__sidebar-meta">Manage separately</span>
                        </span>
                        <ChevronRight size={16} />
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="cms-sections-page__editor" ref={editorRef}>
              {selectedKey ? (
                <>
                  <div className="card cms-sections-page__editor-card">
                    <div className="cms-sections-page__editor-head">
                      <div>
                        <h2>Edit {SECTION_DEFINITIONS[selectedKey]?.label || selectedKey}</h2>
                        <code>{selectedKey}</code>
                      </div>
                      <div className="cms-sections-page__editor-modes">
                        <button type="button" className={!showJson ? 'btn-primary' : 'btn-secondary'} aria-pressed={!showJson} onClick={() => changeMode(false)} title="Visual editor">
                          <Layout size={14} /> Visual
                        </button>
                        <button type="button" className={showJson ? 'btn-primary' : 'btn-secondary'} aria-pressed={showJson} onClick={() => changeMode(true)} title="JSON editor">
                          <Code2 size={14} /> JSON
                        </button>
                      </div>
                    </div>

                    <div className="cms-sections-page__editor-scroll">
                      <CmsSectionEditor sectionKey={selectedKey} form={form} onChange={setForm} showJson={showJson} />
                    </div>

                    <div className="admin-form__field">
                      <label htmlFor="cms-section-status">Status</label>
                      <select id="cms-section-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="cms-sections-page__status">
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>

                    <div className="cms-sections-page__editor-actions admin-form__actions">
                      <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save & Publish'}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowPreviewModal(true)}
                      >
                        <Eye size={14} />
                        Preview
                      </button>
                    </div>
                  </div>

                  <section className="card cms-sections-page__live">
                    <div className="admin-card-head">
                      <h2>Live preview</h2>
                      <span className={`admin-tag ${dirty ? 'admin-tag--orange' : ''}`}>{dirty ? 'Unsaved changes' : 'Current content'}</span>
                    </div>
                    <div className="cms-preview-modal__frame">
                      <div className="cms-preview-modal__viewport">
                        {previewContent}
                      </div>
                    </div>
                  </section>
                </>
              ) : (
                <div className="card cms-sections-page__empty">
                  {loading ? <div role="status" aria-label="Loading content" aria-busy="true" style={{ width: '100%' }}><SkeletonRows count={4} /></div> : 'Select a section to edit its content.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={showPreviewModal && !!selectedKey}
        onClose={() => setShowPreviewModal(false)}
        title={`Preview — ${SECTION_DEFINITIONS[selectedKey]?.label || selectedKey || ''}`}
        size="xl"
        backdrop="blue"
      >
        <p className="admin-preview-hint">
          Live preview of your current editor values (unsaved changes included).
        </p>
        <div className="cms-preview-modal__frame">
          <div className="cms-preview-modal__viewport">
            {previewContent}
          </div>
        </div>
      </Modal>
    </div>
  );
}
