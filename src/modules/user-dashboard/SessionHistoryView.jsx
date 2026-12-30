import { useDebouncedValue } from '../../common/utils/useDebouncedValue.js';
import { LIMITS, DATE_MIN, DATE_MAX, checkAll, limitSearch, validateOption, validateDate } from '../../common/utils/validation.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, Filter, Copy, Download, Calendar, Dumbbell, ChevronRight, Timer, TrendingUp, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { fitnessApi } from '../../common/api/fitnessApi.js';
import { ComparisonPanel } from '../workout-logger/ComparisonPanel.jsx';
import { ExportHistoryModal } from '../export/ExportHistoryModal.jsx';
import { Modal } from '../../common/components/Modal.jsx';
import { DatePickerField } from '../../common/components/DatePickerField.jsx';
import { PageHero } from '../../common/components/PageHero.jsx';
import { SkeletonBlock, SkeletonRows } from '../../common/components/Skeleton.jsx';
import './session-history.css';
import './view-skeletons.css';

const DAY_LABELS = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

const listVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -16 },
  show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 320, damping: 28 } },
};

export function SessionHistoryView() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filters, setFilters] = useState({ from: '', to: '', dayOfWeek: '', search: '' });
  const [exportOpen, setExportOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const detailRequest = useRef(0);
  const [useSplitPane, setUseSplitPane] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024);

  useEffect(() => {
    const onResize = () => setUseSplitPane(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [search] = useDebouncedValue(filters.search);
  const { dayOfWeek } = filters;
  // Ignore half-typed years so they never reach the API.
  const from = validateDate(filters.from) ? '' : filters.from;
  const to = validateDate(filters.to) ? '' : filters.to;
  const listRequest = useRef(0);
  const prefetched = useRef(null);
  const latest = useRef({});
  latest.current = { useSplitPane, selectedId: selected?._id };

  const loadSessions = useCallback(async () => {
    const request = ++listRequest.current;
    setLoading(true);
    try {
      const params = { limit: 50, sortBy: 'sessionDate', sortOrder: 'desc', status: 'completed' };
      if (from) params.from = from;
      if (to) params.to = to;
      if (dayOfWeek) params.dayOfWeek = dayOfWeek;
      if (search) params.search = search;
      // Desktop opens the first session automatically, so fetch its comparison in the same call.
      if (latest.current.useSplitPane) {
        params.includeComparison = 'true';
        if (latest.current.selectedId) params.selectedId = latest.current.selectedId;
      }
      const res = await fitnessApi.getSessions(params);
      if (request !== listRequest.current) return;
      prefetched.current = res.meta.extra || null;
      setSessions(res.data || []);
    } catch (err) {
      if (request === listRequest.current) toast.error(err.message);
    } finally {
      if (request === listRequest.current) setLoading(false);
    }
  }, [from, to, dayOfWeek, search]);

  const openSession = useCallback(async (session) => {
    const request = ++detailRequest.current;
    setSelected(session);
    if (!useSplitPane) setDetailOpen(true);
    const ready = prefetched.current;
    prefetched.current = null;
    if (ready?.sessionId === session._id) {
      setComparison(ready.comparison);
      setDetailLoading(false);
      return;
    }
    setDetailLoading(true);
    setComparison(null);
    try {
      const res = await fitnessApi.getSessionComparison(session._id);
      if (request === detailRequest.current) setComparison(res.data[0]);
    } catch {
      if (request === detailRequest.current) toast.error('Could not load comparison');
    } finally {
      if (request === detailRequest.current) setDetailLoading(false);
    }
  }, [useSplitPane]);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  useEffect(() => {
    if (useSplitPane && !loading && sessions.length === 0 && selected) {
      detailRequest.current += 1;
      setSelected(null);
      setComparison(null);
      setDetailLoading(false);
    }
  }, [useSplitPane, loading, sessions.length, selected]);

  useEffect(() => {
    if (!useSplitPane || loading || sessions.length === 0) return;
    if (!selected || !sessions.some((s) => s._id === selected._id)) {
      openSession(sessions[0]);
    }
  }, [useSplitPane, loading, sessions, selected, openSession]);

  const closeDetail = () => {
    setDetailOpen(false);
    setSelected(null);
    setComparison(null);
  };

  const handleDuplicate = async (id) => {
    try {
      const res = await fitnessApi.duplicateSession(id);
      toast.success('Workout duplicated — ready to log');
      closeDetail();
      navigate('/log', { state: { bulkSession: res.data[0], mode: 'bulk' } });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExportReport = async (sessionId) => {
    try {
      await fitnessApi.exportReport({ sessionId, format: 'pdf' });
      toast.success('Report downloaded');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalVolume = sessions.reduce((s, x) => s + (x.totalVolume || 0), 0);

  return (
    <div className="session-history">
      <div className="session-history__top">
      <PageHero
        className="training-hero"
        eyebrow="Training archive"
        title="Workout History"
        description="Every logged session — planned vs actual, notes, and exports."
        actions={(
          <button type="button" className="btn-secondary training-hero__primary" onClick={() => setExportOpen(true)}>
            <Download size={14} /> Export History
          </button>
        )}
      />

      <motion.div
        className={`session-history__stats${loading ? ' session-history__stats--loading' : ''}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
      >
        {loading ? (
          <>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="gw-sk-card gw-sk-stat" aria-hidden="true">
                <div className="gw-sk-stack gw-sk-grow">
                  <SkeletonBlock width="55%" height={12} />
                  <SkeletonBlock width="35%" height={28} />
                </div>
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="session-history__stat">
              <Calendar size={18} />
              <strong>{sessions.length}</strong>
              <span>Sessions</span>
            </div>
            <div className="session-history__stat">
              <Dumbbell size={18} />
              <strong>{(totalVolume / 1000).toFixed(1)}K</strong>
              <span>Total kg</span>
            </div>
            <div className="session-history__stat">
              <TrendingUp size={18} />
              <strong>{sessions.filter((s) => s.loggingMode === 'bulk').length}</strong>
              <span>Post-gym logs</span>
            </div>
            <div className="session-history__stat">
              <Timer size={18} />
              <strong>{sessions.filter((s) => s.loggingMode === 'live').length}</strong>
              <span>Live sessions</span>
            </div>
          </>
        )}
      </motion.div>

      <motion.div
        className="session-history__filters card"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
      >
        <Filter size={14} aria-hidden />
        <DatePickerField label="From" max={filters.to || DATE_MAX} value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} aria-label="From date" />
        <DatePickerField label="To" min={filters.from || DATE_MIN} value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} aria-label="To date" />
        <select value={filters.dayOfWeek} onChange={(e) => checkAll(validateOption(e.target.value, Object.keys(DAY_LABELS), 'Day', { required: false })) && setFilters({ ...filters, dayOfWeek: e.target.value })} aria-label="Day filter">
          <option value="">All days</option>
          {Object.entries(DAY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <div className="session-history__search">
          <Search size={14} />
          <input aria-label="Search notes" placeholder="Search notes…" maxLength={LIMITS.search} value={filters.search} onChange={(e) => setFilters({ ...filters, search: limitSearch(e.target.value) })} />
        </div>
        {Object.values(filters).some(Boolean) && (
          <button type="button" className="btn-secondary session-history__clear" onClick={() => setFilters({ from: '', to: '', dayOfWeek: '', search: '' })}>
            <X size={14} /> Clear filters
          </button>
        )}
      </motion.div>
      </div>

      <div className={`session-history__body${useSplitPane ? ' session-history__body--split' : ''}`}>
      <div className="session-history__list-wrap">
        {loading && (
          <div className="gw-sk-history-list gw-sk-stack" role="status" aria-label="Loading workout history" aria-busy="true">
            <SkeletonRows count={4} />
          </div>
        )}

        {!loading && sessions.length === 0 && (
          <motion.div className="session-history__empty card" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
            <Dumbbell size={40} color="var(--color-primary)" />
            <h3>{Object.values(filters).some(Boolean) ? 'No matching workouts' : 'No workouts yet'}</h3>
            <p>{Object.values(filters).some(Boolean)
              ? 'Try changing or clearing your filters to see more sessions.'
              : 'Log your first session after the gym — it will appear here with full comparison data.'}</p>
            <button type="button" className="btn-primary" onClick={() => navigate('/log')}>Log a Workout</button>
          </motion.div>
        )}

        {!loading && sessions.length > 0 && (
          <motion.div className="session-history__list" variants={listVariants} initial="hidden" animate="show">
            {sessions.map((s) => (
              <motion.button
                key={s._id}
                type="button"
                className={`session-history__item${selected?._id === s._id ? ' session-history__item--active' : ''}`}
                variants={itemVariants}
                whileHover={{ scale: 1.005 }}
                aria-pressed={selected?._id === s._id}
                whileTap={{ scale: 0.99 }}
                onClick={() => openSession(s)}
              >
                <div className="session-history__item-date">
                  {new Date(s.sessionDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </div>
                <div className="session-history__item-body">
                  <strong>{s.dayOfWeek?.charAt(0).toUpperCase() + s.dayOfWeek?.slice(1)}</strong>
                  <span>{s.totalVolume?.toLocaleString()} kg · {s.loggingMode === 'bulk' ? 'Post-gym' : 'Live'}</span>
                  {s.overallNote && <em className="session-history__item-note">{s.overallNote.slice(0, 60)}{s.overallNote.length > 60 ? '…' : ''}</em>}
                </div>
                <ChevronRight size={18} className="session-history__item-chevron" />
              </motion.button>
            ))}
          </motion.div>
        )}
      </div>

      {useSplitPane && (
        <aside className="session-history__detail">
          {!selected && loading && (
            <div className="gw-sk-stack gw-sk-section" role="status" aria-label="Loading workout details">
              <SkeletonBlock width="50%" height={28} />
              <SkeletonBlock width="75%" height={14} />
              <SkeletonRows count={4} />
            </div>
          )}
          {!selected && !loading && (
            <div className="session-history__detail-empty">
              <Dumbbell size={40} color="var(--color-primary)" />
              <p>Select a session from the list to view full comparison</p>
            </div>
          )}
          {selected && (
            <>
              <div className="session-history__detail-header">
                <h3 className="session-history__detail-title">
                  {new Date(selected.sessionDate).toLocaleDateString(undefined, {
                    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric',
                  })}
                </h3>
                {selected.overallNote && (
                  <blockquote className="session-history__modal-note">&ldquo;{selected.overallNote}&rdquo;</blockquote>
                )}
                <div className="session-history__modal-meta">
                  <span>Volume: {selected.totalVolume?.toLocaleString()} kg</span>
                  {selected.durationMinutes != null && <span>Duration: {selected.durationMinutes} min</span>}
                  <span>Mode: {selected.loggingMode === 'bulk' ? 'Post-gym log' : 'Live tracking'}</span>
                </div>
              </div>
              <div className="session-history__detail-scroll">
                {detailLoading && <div role="status" aria-label="Loading comparison"><SkeletonRows count={4} /></div>}
                {!detailLoading && (
                  comparison
                    ? <ComparisonPanel comparison={comparison} embedded />
                    : <p className="session-history__muted">No comparison data</p>
                )}
              </div>
              <div className="session-history__detail-footer">
                <button type="button" className="btn-secondary" onClick={() => navigate(`/workout/${selected._id}`)}>
                  Edit details
                </button>
                <button type="button" className="btn-secondary" onClick={() => handleDuplicate(selected._id)}>
                  <Copy size={14} /> Duplicate workout
                </button>
                <button type="button" className="btn-secondary" onClick={() => handleExportReport(selected._id)}>
                  <Download size={14} /> Export PDF
                </button>
              </div>
            </>
          )}
        </aside>
      )}
      </div>

      <Modal
        open={detailOpen && !useSplitPane}
        onClose={closeDetail}
        title={selected ? `${selected.dayOfWeek?.toUpperCase()} — ${new Date(selected.sessionDate).toLocaleDateString()}` : 'Session'}
        size="lg"
        scrollBody
        footer={selected && (
          <>
                <button type="button" className="btn-secondary" onClick={() => navigate(`/workout/${selected._id}`)}>
                  Edit details
                </button>
                <button type="button" className="btn-secondary" onClick={() => handleDuplicate(selected._id)}>
                  <Copy size={14} /> Duplicate
                </button>
            <button type="button" className="btn-secondary" onClick={() => handleExportReport(selected._id)}>
              <Download size={14} /> PDF Report
            </button>
            <button type="button" className="btn-primary" onClick={closeDetail}>Close</button>
          </>
        )}
      >
        {detailLoading && <div role="status" aria-label="Loading comparison"><SkeletonRows count={4} /></div>}
        {!detailLoading && selected && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {selected.overallNote && (
              <blockquote className="session-history__modal-note">&ldquo;{selected.overallNote}&rdquo;</blockquote>
            )}
            <div className="session-history__modal-meta">
              <span>Volume: {selected.totalVolume?.toLocaleString()} kg</span>
              {selected.durationMinutes != null && <span>Duration: {selected.durationMinutes} min</span>}
              <span>Mode: {selected.loggingMode === 'bulk' ? 'Post-gym log' : 'Live tracking'}</span>
            </div>
            {comparison ? <ComparisonPanel comparison={comparison} /> : <p className="session-history__muted">No comparison data</p>}
          </motion.div>
        )}
      </Modal>

      <ExportHistoryModal open={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
}
