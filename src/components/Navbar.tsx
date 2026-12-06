import { useState } from 'react';
import type { AppPage } from '../types/api';

interface NavbarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage, anchorId?: string) => void;
}

export function Navbar({ activePage, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: AppPage, anchorId?: string) => {
    setMobileOpen(false);
    onNavigate(page, anchorId);
  };

  const navItems: { id: AppPage; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'weather', label: 'Weather' },
    { id: 'characters', label: 'Characters' },
    { id: 'about', label: 'About' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNav('home', 'home-top')}
            className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded-sm text-left cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary shadow-sm group-hover:bg-light-secondary transition-colors duration-state-change ease-state-change shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                hub
              </span>
            </span>
            <span className="flex flex-col">
              <span className="font-headline text-title-md text-light-primary leading-none whitespace-nowrap">
                API Explorer
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant hidden sm:inline whitespace-nowrap">
                Async Fetch Platform
              </span>
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-gutter-xl">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`font-label text-label-lg py-1 transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded-sm ${
                    isActive
                      ? 'text-light-secondary border-b-2 border-light-secondary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('about', 'site-footer')}
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-secondary py-1 transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded-sm"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                code
              </span>
              <span>GitHub</span>
            </button>
          </nav>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              id="mobile-menu-toggle"
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low hover:border-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-[background-color,border-color] duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {mobileOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-gutter-md"
        >
          <div className="flex flex-col gap-gutter-sm">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-left px-3 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'text-light-secondary bg-light-surface-container-low'
                      : 'text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('about', 'site-footer')}
              className="inline-flex items-center gap-2 px-3 py-2 rounded font-label text-label-lg text-light-primary hover:bg-light-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                code
              </span>
              <span>GitHub</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
