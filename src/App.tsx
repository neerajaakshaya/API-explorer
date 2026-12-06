import { useCallback, useEffect, useState } from 'react';
import { AboutView } from './components/AboutView';
import { CharactersView } from './components/CharactersView';
import { DocsModal } from './components/DocsModal';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { WeatherView } from './components/WeatherView';
import type { AppPage } from './types/api';

function parseHashPage(): AppPage {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'weather') return 'weather';
  if (hash === 'characters') return 'characters';
  if (hash === 'about' || hash === 'site-footer') return 'about';
  return 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>(() => parseHashPage());
  const [docsOpen, setDocsOpen] = useState(false);

  useEffect(() => {
    const handleHashChange = () => {
      setActivePage(parseHashPage());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = useCallback((page: AppPage, anchorId?: string) => {
    setActivePage(page);
    const targetHash = anchorId === 'site-footer' ? '#site-footer' : `#${page}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }

    requestAnimationFrame(() => {
      if (anchorId) {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <Navbar activePage={activePage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomeView onNavigate={handleNavigate} onOpenDocs={() => setDocsOpen(true)} />
        )}
        {activePage === 'weather' && <WeatherView />}
        {activePage === 'characters' && <CharactersView />}
        {activePage === 'about' && <AboutView onNavigate={handleNavigate} />}
      </main>

      <Footer onNavigate={handleNavigate} />

      <DocsModal open={docsOpen} onClose={() => setDocsOpen(false)} />
    </div>
  );
}
