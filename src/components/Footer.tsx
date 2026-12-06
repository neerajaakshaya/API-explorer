import type { AppPage } from '../types/api';

interface FooterProps {
  onNavigate: (page: AppPage, anchorId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-light-outline-variant bg-light-surface py-6">
      <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            API Explorer – Discover the World Through APIs
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-secondary transition-colors cursor-pointer"
          >
            Weather API
          </button>
          <button
            type="button"
            onClick={() => onNavigate('characters')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-secondary transition-colors cursor-pointer"
          >
            Characters API
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-secondary transition-colors cursor-pointer"
          >
            How It Works
          </button>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            Fetch API · ES2024 · TypeScript
          </span>
        </div>
      </div>
    </footer>
  );
}
