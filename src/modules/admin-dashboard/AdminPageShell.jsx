import { Pagination } from '../../common/components/Pagination.jsx';
import { PageHero } from '../../common/components/PageHero.jsx';
import { AdminTableSkeleton } from './AdminSkeleton.jsx';

export function AdminPageShell({
  title,
  description,
  eyebrow = 'GymWeek Admin',
  sectionTitle,
  actions,
  summary,
  filters,
  loading,
  meta,
  onPageChange,
  children,
  bodyClassName = '',
  variant = 'panel',
}) {
  return (
    <div className={`admin-page admin-page--${variant}`}>
      <PageHero
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={actions}
        className="admin-page-hero"
      />

      {summary}

      <div className="admin-page__panel">
        {sectionTitle && (
          <div className="admin-card-head">
            <h2>{sectionTitle}</h2>
          </div>
        )}
        {filters && <div className="admin-page__filters">{filters}</div>}

        <div className={`admin-page__body ${bodyClassName}`.trim()}>
          {loading ? (
            <AdminTableSkeleton rows={5} />
          ) : (
            <>
              <div className="admin-page__table-scroll">{children}</div>
              <Pagination meta={meta} onPageChange={onPageChange} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
