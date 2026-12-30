import { CmsCrudPage } from '../../../common/components/CmsCrudPage.jsx';
import { StatusBadge } from '../../../common/components/StatusBadge.jsx';
import { testimonialsApi } from '../../../common/api/cmsApi.js';
import { AdminPerson } from '../AdminUI.jsx';

export function CmsTestimonialsPage() {
  return (
    <CmsCrudPage
      title="Testimonials"
      description="Curate the stories and experiences shared by your members."
      addLabel="Add Testimonial"
      api={testimonialsApi}
      renderCard={(row, actions) => {
        const rating = Math.max(0, Math.min(5, Math.round(Number(row.rating) || 0)));
        return (
          <>
            <div className="admin-content-card__top">
              <span className="admin-stars" aria-label={`${rating} out of 5 stars`}>
                {'★'.repeat(rating)}<span className="admin-stars__empty">{'★'.repeat(5 - rating)}</span>
              </span>
              <div className="admin-content-card__tags">
                <StatusBadge status={row.status} />
                {!row.isApproved && <span className="admin-tag admin-tag--orange">Awaiting approval</span>}
              </div>
            </div>
            <blockquote className="admin-testimonial-card__quote">&ldquo;{row.quote}&rdquo;</blockquote>
            <div className="admin-content-card__bottom">
              <AdminPerson name={row.authorName} subtitle={row.authorDesignation || 'Member'} />
              {actions}
            </div>
          </>
        );
      }}
      emptyForm={{ authorName: '', authorDesignation: '', quote: '', rating: 5, isApproved: false, order: 0, status: 'draft' }}
      columns={[
        { key: 'authorName', label: 'Author' },
        { key: 'rating', label: 'Rating' },
        { key: 'status', label: 'Status' },
        { key: 'quote', label: 'Quote', render: (r) => `${r.quote?.slice(0, 50)}...` },
      ]}
      formFields={[
        { name: 'authorName', label: 'Author Name', required: true, maxLength: 100 },
        { name: 'authorDesignation', label: 'Designation', maxLength: 150 },
        { name: 'quote', label: 'Quote', type: 'textarea', rows: 4, required: true, maxLength: 2000 },
        { name: 'rating', label: 'Rating', type: 'number', min: 1, max: 5 },
        { name: 'order', label: 'Order', type: 'number', min: -10000, max: 10000 },
        { name: 'status', label: 'Status', type: 'select', options: ['draft', 'published', 'archived'] },
        { name: 'isApproved', label: 'Approved for display on the website', type: 'checkbox' },
      ]}
      renderPreview={(form) => (
        <div style={{ padding: '24px', textAlign: 'center' }}>
          <div style={{ fontSize: '1.1rem', fontStyle: 'italic', marginBottom: '16px' }}>&ldquo;{form.quote || 'Your testimonial quote...'}&rdquo;</div>
          <div style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{form.authorName || 'Author'}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{form.authorDesignation}</div>
        </div>
      )}
    />
  );
}
