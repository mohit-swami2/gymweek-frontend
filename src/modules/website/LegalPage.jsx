import { sanitizeHtml } from '../../common/utils/sanitize.js';
import { SkeletonBlock } from '../../common/components/Skeleton.jsx';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { websiteApi } from '../../common/api/client.js';
import { PageHero } from '../../common/components/PageHero.jsx';
import { useWebsiteCms } from './hooks/useWebsiteCms.js';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';
import { scrollToSection } from './navUtils.js';

function withoutDuplicateTitle(content, title) {
  if (typeof content !== 'string') return content;
  const normalize = (text) => text
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return content.replace(/^\s*<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>\s*/i, (match, level, heading) => (
    normalize(heading) === normalize(title) ? '' : match
  ));
}

export function LegalPage({ type }) {
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [headings, setHeadings] = useState([]);
  const [active, setActive] = useState('');
  const bodyRef = useRef(null);
  const { getSection } = useWebsiteCms();

  const isTerms = type === 'terms';
  const pageTitle = isTerms ? 'Terms & Conditions' : 'Privacy Policy';
  const apiPath = isTerms ? '/cms/terms/terms-and-conditions' : '/cms/privacy/privacy-policy';
  const html = useMemo(() => (doc ? sanitizeHtml(withoutDuplicateTitle(doc.content, doc.title || pageTitle)) : ''), [doc, pageTitle]);

  useEffect(() => {
    document.documentElement.classList.add('gw-public-site');
    window.scrollTo(0, 0);
    document.title = `${pageTitle} — GymWeek`;
    return () => document.documentElement.classList.remove('gw-public-site');
  }, [type, pageTitle]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDoc(null);
    setHeadings([]);
    websiteApi.get(apiPath)
      .then((res) => { if (!cancelled) setDoc(res.data?.[0] || null); })
      .catch(() => { if (!cancelled) setDoc(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [apiPath]);

  useLayoutEffect(() => {
    if (loading || !doc || !bodyRef.current) {
      setHeadings([]);
      return;
    }
    const elements = Array.from(bodyRef.current.querySelectorAll('h1, h2, h3, h4'));
    const list = elements
      .filter((el) => el.textContent.trim())
      .map((el, i) => {
        el.id = `legal-${type}-section-${i + 1}`;
        return {
          id: el.id,
          title: el.textContent.trim().replace(/^\d+[.)]\s*/, ''),
        };
      });
    const result = list.length ? list : [{ id: `legal-${type}-document`, title: doc.title || pageTitle }];
    setHeadings(result);
    setActive(result[0].id);
  }, [doc, loading, type, pageTitle]);

  useEffect(() => {
    if (!headings.length) return undefined;
    const update = () => {
      let current = headings[0].id;
      for (const heading of headings) {
        const el = document.getElementById(heading.id);
        if (el && el.getBoundingClientRect().top <= 140) current = heading.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && window.scrollY > 0) {
        current = headings[headings.length - 1].id;
      }
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [headings]);

  useEffect(() => {
    if (headings.length && window.location.hash) scrollToSection(window.location.hash);
  }, [headings]);

  return (
    <div className="landing-page uw-site uw-site--legal">
      <div className="landing-page__content uw-container">
        <Navbar section={getSection('site_navbar')} />
        <main className="uw-legal">
          <PageHero
            eyebrow="GymWeek information"
            title={(!loading && doc?.title) || pageTitle}
            description="Clear information about using GymWeek and managing your account."
            className="uw-legal__hero"
            actions={(
              <Link to="/" className="uw-btn uw-btn--dark">
                <ArrowLeft size={16} /> Back to Home
              </Link>
            )}
          />
          <div className={`uw-legal__grid${loading || !doc ? ' uw-legal__grid--single' : ''}`}>
            {!loading && doc && (
              <aside className="uw-card uw-legal__toc">
                <h2>On this page</h2>
                <nav aria-label="On this page">
                  {headings.map((heading) => (
                    <a key={heading.id} href={`#${heading.id}`}
                      className={active === heading.id ? 'is-active' : undefined}
                      aria-current={active === heading.id ? 'location' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        setActive(heading.id);
                        scrollToSection(`#${heading.id}`);
                        window.history.replaceState(window.history.state, '', `#${heading.id}`);
                      }}>
                      {heading.title}
                    </a>
                  ))}
                </nav>
              </aside>
            )}
            <div className="uw-card uw-legal__document" id={`legal-${type}-document`}>
              <div className="uw-legal__toolbar">
                <div>
                  {!loading && doc?.version && <span className="uw-tag">Version {doc.version}</span>}
                </div>
                <nav className="uw-tabs" aria-label="Legal documents">
                  <Link to="/terms" className={isTerms ? 'is-active' : undefined} aria-current={isTerms ? 'page' : undefined}>Terms</Link>
                  <Link to="/privacy" className={!isTerms ? 'is-active' : undefined} aria-current={!isTerms ? 'page' : undefined}>Privacy</Link>
                </nav>
              </div>
              {loading ? (
                <div className="gw-sk-card gw-sk-section" role="status" aria-label="Loading document"><SkeletonBlock width="40%" height={28} /><SkeletonBlock width="100%" height={14} /><SkeletonBlock width="95%" height={14} /><SkeletonBlock width="100%" height={14} /><SkeletonBlock width="80%" height={14} /><SkeletonBlock width="100%" height={14} /><SkeletonBlock width="90%" height={14} /><SkeletonBlock width="60%" height={14} /></div>
              ) : doc ? (
                <article
                  ref={bodyRef}
                  className="uw-prose"
                  dangerouslySetInnerHTML={{ __html: html || '' }}
                />
              ) : (
                <div className="uw-legal__empty">
                  <p>Unable to load this page. Please try again later.</p>
                  <Link to="/" className="uw-btn uw-btn--primary">
                    <ArrowLeft size={16} /> Return Home
                  </Link>
                </div>
              )}
            </div>
          </div>
        </main>
        <Footer section={getSection('site_footer')} />
      </div>
    </div>
  );
}
