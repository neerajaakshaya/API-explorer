import { useEffect, useState } from 'react';

interface DocsModalProps {
  open: boolean;
  onClose: () => void;
}

const REFERENCE_SNIPPET = `async function fetchEndpoint(endpointUrl) {
  const controller = new AbortController();
  const res = await fetch(endpointUrl, { signal: controller.signal });
  if (!res.ok) {
    throw new Error(\`HTTP \${res.status}: \${res.statusText}\`);
  }
  const payload = await res.json();
  return payload;
}`;

export function DocsModal({ open, onClose }: DocsModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(REFERENCE_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      id="docs-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-scrim/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="docs-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="docs-modal-title" className="font-headline text-headline-md text-light-primary">
            Async Fetch Reference
          </h2>
          <button
            id="close-docs-btn"
            type="button"
            aria-label="Close documentation"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Every endpoint in API Explorer uses standard{' '}
          <code className="font-mono text-mono-sm text-light-primary">async/await</code> patterns with{' '}
          <code className="font-mono text-mono-sm text-light-primary">try/catch</code> error handling and response status verification:
        </p>
        <div className="relative">
          <pre className="p-4 rounded-md bg-light-primary text-light-on-primary font-mono text-mono-sm overflow-x-auto leading-relaxed">
            {REFERENCE_SNIPPET}
          </pre>
          <button
            type="button"
            onClick={handleCopy}
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary-container text-light-on-primary border border-light-on-primary-container/30 hover:bg-light-secondary transition-colors font-label text-label-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <p className="font-label text-label-sm text-light-primary">Weather Telemetry</p>
            <p className="font-mono text-mono-sm text-light-secondary truncate">
              api.open-meteo.com/v1/forecast
            </p>
          </div>
          <div className="p-3 rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <p className="font-label text-label-sm text-light-primary">Characters Catalog</p>
            <p className="font-mono text-mono-sm text-light-secondary truncate">
              rickandmortyapi.com/api/character
            </p>
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            id="dismiss-docs-btn"
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-secondary-container transition-colors duration-state-change cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
