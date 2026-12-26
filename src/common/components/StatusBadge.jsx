const STATUS_LABELS = {
  published: 'Published',
  draft: 'Draft',
  archived: 'Archived',
  pending: 'Pending',
  in_progress: 'In Progress',
  fulfilled: 'Fulfilled',
  completed: 'Completed',
  active: 'Active',
  restricted: 'Restricted',
  inactive: 'Inactive',
};

export function StatusBadge({ status }) {
  const raw = (status || 'draft').replace(/([a-z])([A-Z])/g, '$1_$2');
  const key = raw.toLowerCase().replace(' ', '_');
  const cls = `badge badge-${key}`;
  return <span className={cls}>{STATUS_LABELS[key] || status}</span>;
}
