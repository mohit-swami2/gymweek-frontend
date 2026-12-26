import { Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, MessageSquare, Palette, FileText, Star, Mail, Shield, ScrollText, LogOut, ChevronDown, Dumbbell, Quote, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAdminAuth } from '../auth/AdminAuthContext.jsx';
import { AdminOverview } from './AdminOverview.jsx';
import { UsersManagement } from './UsersManagement.jsx';
import { ContactsManagement } from './ContactsManagement.jsx';
import { ThemeSettings } from './ThemeSettings.jsx';
import { CmsSectionsPage } from './cms/CmsSectionsPage.jsx';
import { CmsTestimonialsPage } from './cms/CmsTestimonialsPage.jsx';
import { CmsEmailTemplatesPage } from './cms/CmsEmailTemplatesPage.jsx';
import { CmsTermsPage } from './cms/CmsTermsPage.jsx';
import { CmsPrivacyPage } from './cms/CmsPrivacyPage.jsx';
import { ExercisesManagement } from './ExercisesManagement.jsx';
import { QuotesManagement } from './QuotesManagement.jsx';

const cmsItems = [
  { to: '/admin/cms/sections', label: 'Website Content', icon: FileText },
  { to: '/admin/cms/testimonials', label: 'Testimonials', icon: Star },
  { to: '/admin/cms/email-templates', label: 'Email Templates', icon: Mail },
  { to: '/admin/cms/terms', label: 'Terms & Conditions', icon: ScrollText },
  { to: '/admin/cms/privacy', label: 'Privacy Policy', icon: Shield },
];

export function AdminDashboardLayout() {
  const { admin, logout } = useAdminAuth();
  const [cmsOpen, setCmsOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const navStyle = ({ isActive }) => ({
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '10px 12px', borderRadius: '8px', textDecoration: 'none',
    background: isActive ? 'var(--color-primary)' : 'transparent',
    color: isActive ? 'var(--primary-foreground, #fff)' : 'var(--color-text-muted)',
    fontWeight: isActive ? 600 : 500, fontSize: '0.875rem',
  });

  return (
    <div className="admin-shell">
      <header className="admin-mobile-header">
        <div className="gymweek-logo">GYM<span>WEEK</span> <small>Admin</small></div>
        <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="admin-navigation" aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      {menuOpen && <button type="button" className="admin-mobile-backdrop" aria-label="Close admin menu" onClick={() => setMenuOpen(false)} />}
      <aside id="admin-navigation" className={`admin-sidebar${menuOpen ? ' admin-sidebar--open' : ''}`}
        onClick={(e) => { if (e.target.closest('a')) setMenuOpen(false); }}>
        <div style={{ padding: '8px 12px', marginBottom: '24px' }}>
          <div className="gymweek-logo">GYM<span>WEEK</span></div>
          <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>Super Admin Panel</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>{admin?.email}</div>
        </div>

        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <NavLink to="/admin" end style={navStyle}><LayoutDashboard size={16} /> Overview</NavLink>
          <NavLink to="/admin/users" style={navStyle}><Users size={16} /> Users</NavLink>
          <NavLink to="/admin/exercises" style={navStyle}><Dumbbell size={16} /> Exercises</NavLink>
          <NavLink to="/admin/contacts" style={navStyle}><MessageSquare size={16} /> Contacts</NavLink>
          <NavLink to="/admin/themes" style={navStyle}><Palette size={16} /> Themes</NavLink>
          <NavLink to="/admin/quotes" style={navStyle}><Quote size={16} /> Quotes</NavLink>

          <button type="button" onClick={() => setCmsOpen(!cmsOpen)} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 12px', background: 'none', border: 'none',
            color: 'var(--color-text-muted)', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><FileText size={16} /> CMS</span>
            <ChevronDown size={14} style={{ transform: cmsOpen ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
          </button>
          {cmsOpen && cmsItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({ ...navStyle({ isActive }), paddingLeft: '36px', fontSize: '0.8rem' })}>
              <Icon size={14} /> {label}
            </NavLink>
          ))}
        </nav>

        <button type="button" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: 'none', border: 'none', color: 'var(--color-text-muted)', fontSize: '0.875rem', cursor: 'pointer' }}>
          <LogOut size={16} /> Logout
        </button>
      </aside>

      <main className="admin-main">
        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="users" element={<UsersManagement />} />
          <Route path="exercises" element={<ExercisesManagement />} />
          <Route path="contacts" element={<ContactsManagement />} />
          <Route path="themes" element={<ThemeSettings />} />
          <Route path="quotes" element={<QuotesManagement />} />
          <Route path="cms/sections" element={<CmsSectionsPage />} />
          <Route path="cms/testimonials" element={<CmsTestimonialsPage />} />
          <Route path="cms/email-templates" element={<CmsEmailTemplatesPage />} />
          <Route path="cms/terms" element={<CmsTermsPage />} />
          <Route path="cms/privacy" element={<CmsPrivacyPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}
