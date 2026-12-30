import { SkeletonHero, SkeletonStats } from '../../common/components/Skeleton.jsx';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { websiteApi } from '../../common/api/client.js';
import { Navbar } from './Navbar.jsx';
import { Hero } from './Hero.jsx';
import { Features } from './Features.jsx';
import { TelegramCoach } from './TelegramCoach.jsx';
import { Testimonials } from './Testimonials.jsx';
import { Contact } from './Contact.jsx';
import { Footer } from './Footer.jsx';
import { RevealSection } from './RevealSection.jsx';
import { scrollToSection } from './navUtils.js';
import { TrophyShowcaseSection } from '../gamification/showcaseEntry.jsx';

export function LandingPage() {
  const [cms, setCms] = useState({ sections: [], testimonials: [] });
  const [ready, setReady] = useState(false);
  const location = useLocation();
  const getSection = (key) => cms.sections.find((s) => s.sectionKey === key);
  const testimonials = cms.testimonials;
  const meta = getSection('site_meta')?.content || {};

  useEffect(() => {
    document.documentElement.classList.add('gw-public-site');
    return () => document.documentElement.classList.remove('gw-public-site');
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      websiteApi.get('/cms/sections'),
      websiteApi.get('/cms/testimonials'),
    ]).then(([sections, reviews]) => {
      if (cancelled) return;
      const data = (result) => (
        result.status === 'fulfilled' && Array.isArray(result.value.data) ? result.value.data : []
      );
      setCms({ sections: data(sections), testimonials: data(reviews) });
      setReady(true);
      if (sections.status === 'rejected' || reviews.status === 'rejected') {
        toast.error('Failed to load page content');
      }
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (meta.pageTitle) document.title = meta.pageTitle;
  }, [meta.pageTitle]);

  useEffect(() => {
    if (!ready || !location.hash) return undefined;
    const frame = window.requestAnimationFrame(() => scrollToSection(location.hash));
    return () => window.cancelAnimationFrame(frame);
  }, [ready, location.hash, location.key]);

  return (
    <div className={`landing-page uw-site${ready ? ' landing-page--ready' : ''}`}>
      <div className="landing-page__content uw-container">
        <Navbar section={getSection('site_navbar')} />
        {!ready ? (
          <main className="gw-sk-page" role="status" aria-label={meta.loaderLabel || 'Loading'} style={{ padding: '32px 0' }}><SkeletonHero /><SkeletonStats count={3} /></main>
        ) : (
          <main className="landing-page__main">
            <Hero section={getSection('hero_section')} />
            <div className="uw-ticker" aria-hidden="true">
              <span>Plan your week</span><i>✦</i>
              <span>Own your workout</span><i>✦</i>
              <span className="uw-desktop-only">Build your streak</span>
            </div>
            <RevealSection><Features section={getSection('features')} /></RevealSection>
            <RevealSection><TrophyShowcaseSection /></RevealSection>
            <RevealSection><TelegramCoach /></RevealSection>
            <RevealSection>
              <Testimonials
                testimonials={testimonials}
                title={getSection('testimonials_section')?.title}
                subtitle={getSection('testimonials_section')?.subtitle}
              />
            </RevealSection>
            <RevealSection><Contact section={getSection('contact_section')} /></RevealSection>
            <Footer section={getSection('site_footer')} />
          </main>
        )}
      </div>
    </div>
  );
}
