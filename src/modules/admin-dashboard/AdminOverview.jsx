import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Dumbbell, Calendar, Activity, Flame, Trophy, Mail, Download, TrendingUp, FileText,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { toast } from 'sonner';
import { dashboardApi } from '../../common/api/cmsApi.js';
import { PageHero } from '../../common/components/PageHero.jsx';
import { DataTable } from '../../common/components/DataTable.jsx';
import { StatusBadge } from '../../common/components/StatusBadge.jsx';
import { AdminDashboardSkeleton } from './AdminSkeleton.jsx';
import { AdminPerson, AdminStats } from './AdminUI.jsx';

const STAT_CARDS = [
  { key: 'totalUsers', label: 'Total Users', icon: Users, color: 'var(--color-primary)', description: 'All registered accounts' },
  { key: 'activeUsers', label: 'Active Users', icon: TrendingUp, color: '#b69cff', description: 'Active accounts' },
  { key: 'totalPlans', label: 'Weekly Plans', icon: Calendar, color: '#ffab66', description: 'Plans created' },
  { key: 'completedSessions', label: 'Workouts Done', icon: Activity, color: '#65c8ff', description: 'Completed sessions' },
  { key: 'totalCheckIns', label: 'Check-ins', icon: Flame, secondary: true },
  { key: 'totalPrs', label: 'Personal Records', icon: Trophy, secondary: true },
  { key: 'activeExercises', label: 'Exercises', icon: Dumbbell, secondary: true },
  { key: 'pendingContacts', label: 'Pending Leads', icon: Mail, secondary: true },
];

const RANK_COLORS = ['var(--color-primary)', '#b69cff', '#ffab66', '#65c8ff'];

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const tooltipStyle = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 12,
  color: 'var(--color-text)',
  fontSize: 12,
};

function groupWeeklySessions(rows = []) {
  if (!rows.length) return [];
  const dayMs = 86400000;
  const now = new Date();
  let end = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const parsed = rows.map((row) => ({ ...row, time: Date.parse(row.date) }));
  if (parsed.some((row) => !Number.isFinite(row.time))) return rows;
  parsed.forEach((row) => { if (row.time > end) end = row.time; });

  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = end - ((11 - i) * 7 + 6) * dayMs;
    return {
      date: new Date(start).toISOString().slice(0, 10),
      label: new Date(start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      sessions: 0,
    };
  });
  parsed.forEach((row) => {
    const daysAgo = Math.floor((end - row.time) / dayMs);
    const index = Math.max(0, 11 - Math.floor(daysAgo / 7));
    weeks[index].sessions += row.sessions || 0;
  });
  return weeks;
}

function Chart({ children, data }) {
  if (!data?.length) return <div className="admin-chart-empty">No activity recorded for this period.</div>;
  return <ResponsiveContainer width="100%" height={230}>{children}</ResponsiveContainer>;
}

export function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    dashboardApi.getStats()
      .then((res) => setStats(res.data[0]))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await dashboardApi.exportReport();
      const report = res.data[0];
      downloadJson(`gymweek-report-${new Date().toISOString().slice(0, 10)}.json`, report);
      toast.success('Report exported');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <AdminDashboardSkeleton />;
  }

  const summary = stats?.summary || {};
  const charts = stats?.charts || {};
  const weeklyWorkouts = groupWeeklySessions(charts.sessions || []);

  const axis = (
    <XAxis
      dataKey="label"
      tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
      axisLine={false}
      tickLine={false}
      interval="preserveStartEnd"
      minTickGap={24}
      tickMargin={10}
    />
  );

  const activityColumns = [
    {
      key: 'userName',
      label: 'User',
      render: (s) => <AdminPerson name={s.userName} subtitle={s.userEmail} />,
    },
    { key: 'dayOfWeek', label: 'Day', render: (s) => <span className="admin-capitalize">{s.dayOfWeek || '—'}</span> },
    { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    { key: 'totalVolume', label: 'Volume', render: (s) => `${(s.totalVolume || 0).toLocaleString()} kg` },
  ];

  return (
    <div className="admin-dashboard">
      <PageHero
        eyebrow="GymWeek Admin"
        title="Platform Overview"
        description="Live stats across users, workouts, progress, and leads."
        className="admin-page-hero"
        actions={(
          <>
            <Link to="/admin/users" className="btn-primary"><Users size={16} /> Manage users</Link>
            <Link to="/admin/cms/sections" className="btn-secondary"><FileText size={16} /> Website content</Link>
            <button type="button" className="btn-secondary" onClick={handleExport} disabled={exporting}>
              <Download size={16} />
              {exporting ? 'Exporting...' : 'Export Full Report'}
            </button>
          </>
        )}
      />

      <AdminStats items={STAT_CARDS.map((card) => ({ ...card, value: summary[card.key] ?? 0 }))} />

      <div className="admin-dashboard__charts">
        <section className="card admin-chart-card">
          <div className="admin-chart-card__head">
            <h2>New user registrations</h2>
            <span className="admin-tag admin-tag--gray">30 days</span>
          </div>
          <Chart data={charts.registrations}>
            <AreaChart data={charts.registrations || []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="admin-registrations" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-border)" />
              {axis}
              <YAxis hide allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: 'var(--color-text)' }} itemStyle={{ color: 'var(--color-text)' }} />
              <Area type="monotone" dataKey="count" name="Registrations" stroke="var(--color-primary)" fill="url(#admin-registrations)" strokeWidth={2.5} />
            </AreaChart>
          </Chart>
        </section>

        <section className="card admin-chart-card">
          <div className="admin-chart-card__head">
            <h2>Completed workouts</h2>
            <span className="admin-tag admin-tag--gray">12 weeks</span>
          </div>
          <Chart data={weeklyWorkouts}>
            <BarChart data={weeklyWorkouts} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="admin-sessions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b69cff" stopOpacity={0.85} />
                  <stop offset="100%" stopColor="#b69cff" stopOpacity={0.15} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-border)" />
              {axis}
              <YAxis hide allowDecimals={false} />
              <Tooltip cursor={{ fill: 'var(--color-border)' }} contentStyle={tooltipStyle} labelStyle={{ color: 'var(--color-text)' }} itemStyle={{ color: 'var(--color-text)' }} />
              <Bar dataKey="sessions" name="Workouts" fill="url(#admin-sessions)" radius={[9, 9, 4, 4]} maxBarSize={48}>
                {weeklyWorkouts.map((row, i, arr) => (
                  <Cell key={row.date || i} fill={i === arr.length - 1 ? '#b69cff' : 'url(#admin-sessions)'} />
                ))}
              </Bar>
            </BarChart>
          </Chart>
        </section>

        <section className="card admin-chart-card admin-tint-blue">
          <div className="admin-chart-card__head">
            <h2>Training volume</h2>
            <span className="admin-tag admin-tag--blue">kg</span>
          </div>
          <Chart data={charts.volume}>
            <AreaChart data={charts.volume || []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="admin-volume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#65c8ff" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#65c8ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-border)" />
              {axis}
              <YAxis hide />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: 'var(--color-text)' }} itemStyle={{ color: 'var(--color-text)' }} />
              <Area type="monotone" dataKey="volume" name="Volume (kg)" stroke="#65c8ff" fill="url(#admin-volume)" strokeWidth={2.5} />
            </AreaChart>
          </Chart>
        </section>

        <section className="card admin-table-card">
          <div className="admin-card-head"><h2>Top users by volume</h2></div>
          <div className="admin-ranking">
            {(stats?.topUsers || []).map((u, i) => (
              <div className="admin-ranking__row" key={u.userId}>
                <span className="admin-iconbox" style={{ '--c': RANK_COLORS[i % RANK_COLORS.length] }}><Trophy size={18} /></span>
                <div className="admin-person__text">
                  <strong>{u.name}</strong>
                  <small>{u.sessions} session{u.sessions === 1 ? '' : 's'} · {u.currentStreak || 0}d streak</small>
                </div>
                <strong className="admin-ranking__value">{(u.volume || 0).toLocaleString()} kg</strong>
              </div>
            ))}
            {!stats?.topUsers?.length && <div className="data-table-empty">No training volume recorded yet.</div>}
          </div>
        </section>
      </div>

      <div className="admin-dashboard__highlights card">
        <div className="admin-dashboard__highlight">
          <span>Platform volume</span>
          <strong>{(summary.platformVolume || 0).toLocaleString()} kg</strong>
        </div>
        <div className="admin-dashboard__highlight">
          <span>Total logged workouts</span>
          <strong>{(summary.platformWorkouts || 0).toLocaleString()}</strong>
        </div>
        <div className="admin-dashboard__highlight">
          <span>Avg user streak</span>
          <strong>{summary.avgStreak || 0} days</strong>
        </div>
        <div className="admin-dashboard__highlight">
          <span>In-progress sessions</span>
          <strong>{summary.inProgressSessions || 0}</strong>
        </div>
      </div>

      <section className="card admin-table-card">
        <div className="admin-card-head"><h2>Recent activity</h2></div>
        <DataTable
          columns={activityColumns}
          data={stats?.recentSessions || []}
          emptyMessage="No recent activity yet."
          compact
        />
      </section>
    </div>
  );
}
