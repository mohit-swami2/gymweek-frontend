import { CmsCrudPage } from '../../../common/components/CmsCrudPage.jsx';
import { emailTemplatesApi } from '../../../common/api/cmsApi.js';
import { HtmlPreview } from '../../../common/components/PreviewPanel.jsx';

export function CmsEmailTemplatesPage() {
  return (
    <CmsCrudPage
      title="Email Templates"
      description="Create consistent messages for account access and member communication."
      sectionTitle="Templates"
      addLabel="Add Template"
      inlineEditor="email"
      api={emailTemplatesApi}
      emptyForm={{ key: '', name: '', subject: '', body: '<p>Hello {{name}}</p>', status: 'draft' }}
      columns={[
        { key: 'name', label: 'Name', render: (r) => <strong>{r.name}</strong> },
        { key: 'key', label: 'Key', render: (r) => <code className="admin-muted">{r.key}</code> },
        { key: 'subject', label: 'Subject' },
        { key: 'status', label: 'Status' },
      ]}
      formFields={[
        { name: 'key', label: 'Template Key', required: true, slug: true, maxLength: 120 },
        { name: 'name', label: 'Display Name', required: true, maxLength: 200 },
        { name: 'subject', label: 'Email Subject', required: true, maxLength: 200 },
        { name: 'body', label: 'Email Body (use {{placeholders}})', type: 'richtext', rows: 12, required: true, maxLength: 200000 },
        { name: 'status', label: 'Status', type: 'select', options: ['draft', 'published', 'archived'] },
      ]}
      renderPreview={(form) => <HtmlPreview html={form.body?.replace(/\{\{name\}\}/g, 'Alex').replace(/\{\{resetUrl\}\}/g, '#').replace(/\{\{dashboardUrl\}\}/g, '/dashboard')} />}
    />
  );
}
