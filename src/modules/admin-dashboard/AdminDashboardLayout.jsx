import { Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, MessageSquare, Palette, FileText, Star, Mail, Shield, ScrollText, LogOut, ChevronDown, Dumbbell, Quote, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAdminAuth } from '../auth/AdminAuthContext.jsx';
import { LogoutConfirmModal } from '../../common/components/LogoutConfirmModal.jsx';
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

const mainItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/exercises', label: 'Exercises', icon: Dumbbell },
  { to: '/admin/contacts', label: 'Contacts', icon: MessageSquare },
  { to: '/admin/themes', label: 'Themes', icon: Palette },
  { to: '/admin/quotes', label: 'Quotes', icon: Quote },
];

const cmsItems = [
  { to: '/admin/cms/sections', label: 'Website Content', icon: FileText },
  { to: '/admin/cms/testimonials', label: 'Testimonials', icon: Star },
  { to: '/admin/cms/email-templates', label: 'Email Templates', icon: Mail },
  { to: '/admin/cms/terms', label: 'Terms & Conditions', icon: ScrollText },
  { to: '/admin/cms/privacy', label: 'Privacy Policy', icon: Shield },
];

function AdminLogo() {
  return (
    <div className="admin-brand">
      <span className="admin-brand__icon"><Dumbbell size={20} strokeWidth={2.5} /></span>
      <span className="gymweek-logo">GYM<span>WEEK</span></span>
      <small>ADMIN</small>
    </div>
  );
}

function AdminNavItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `admin-nav__item${isActive ? ' admin-nav__item--active' : ''}`}>
      <Icon size={18} /> <span>{label}</span>
    </NavLink>
  );
}

export function AdminDashboardLayout() {
  const { admin, logout } = useAdminAuth();
  const [cmsOpen, setCmsOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const location = useLocation();
  const sidebarRef = useRef(null);
  const menuButtonRef = useRef(null);
  const mainRef = useRef(null);
  const isCms = location.pathname.startsWith('/admin/cms');

  useEffect(() => {
    setMenuOpen(false);
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [location.pathname]);

  useEffect(() => {
    if (isCms) setCmsOpen(true);
  }, [isCms, location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const media = window.matchMedia('(max-width: 900px)');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const main = mainRef.current;
    main?.setAttribute('inert', '');

    const focusables = () => Array.from(sidebarRef.current?.querySelectorAll('a[href], button:not([disabled])') || [])
      .filter((el) => el.getClientRects().length > 0);
    focusables()[0]?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      } else if (e.key === 'Tab') {
        const items = focusables();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || !sidebarRef.current?.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !sidebarRef.current?.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const onResize = () => { if (!media.matches) setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    media.addEventListener('change', onResize);
    const trigger = menuButtonRef.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      media.removeEventListener('change', onResize);
      document.body.style.overflow = previousOverflow;
      main?.removeAttribute('inert');
      if (media.matches) trigger?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  return (
    <div className="admin-shell">
      <header className="admin-mobile-header">
        <AdminLogo />
        <button ref={menuButtonRef} type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="admin-navigation" aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      {menuOpen && <button type="button" className="admin-mobile-backdrop" aria-label="Close admin menu" tabIndex={-1} onClick={() => setMenuOpen(false)} />}
      <aside ref={sidebarRef} id="admin-navigation" className={`admin-sidebar${menuOpen ? ' admin-sidebar--open' : ''}`}
        onClick={(e) => { if (e.target.closest('a')) setMenuOpen(false); }}>
        <div className="admin-sidebar__brand">
          <AdminLogo />
          <button type="button" className="admin-sidebar__close" onClick={() => setMenuOpen(false)} aria-label="Close admin menu">
            <X size={20} />
          </button>
        </div>
        <div className="admin-sidebar__label">Super Admin Panel</div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {mainItems.map((item) => <AdminNavItem key={item.to} {...item} />)}

          <button type="button" className={`admin-nav__group${isCms ? ' admin-nav__group--active' : ''}`}
            onClick={() => setCmsOpen(!cmsOpen)} aria-expanded={cmsOpen} aria-controls="admin-content-navigation">
            <span>Website &amp; Content</span>
            <ChevronDown size={14} style={{ transform: cmsOpen ? 'rotate(180deg)' : 'none' }} />
          </button>
          <div id="admin-content-navigation" className="admin-nav__content" hidden={!cmsOpen}>
            {cmsItems.map((item) => <AdminNavItem key={item.to} {...item} />)}
          </div>
        </nav>

        <div className="admin-sidebar__bottom">
          {admin?.email && <div className="admin-sidebar__email" title={admin.email}>{admin.email}</div>}
          <button type="button" className="admin-nav__item admin-sidebar__logout" onClick={() => { setMenuOpen(false); setConfirmLogout(true); }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>
      <LogoutConfirmModal
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={logout}
        message="Are you sure you want to log out of the admin panel? You will need to sign in again to continue."
      />

      <main ref={mainRef} className="admin-main">
        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="users" element={<UsersManagement />} />
          <Route path="exercises" element={<ExercisesManagement />} />
          <Route path="contacts" element={<ContactsManagement />} />
          <Route path="themes" element={<ThemeSettings />} />
          <Route path="quotes" element={<QuotesManagement />} />
          <Route path="cms" element={<Navigate to="/admin/cms/sections" replace />} />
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
