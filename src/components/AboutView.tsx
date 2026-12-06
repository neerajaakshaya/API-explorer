import { useState } from 'react';
import type { AppPage } from '../types/api';

interface AboutViewProps {
  onNavigate: (page: AppPage) => void;
}

type SandboxEndpoint = 'weather' | 'characters' | 'not-found';

interface SandboxTrace {
  state: 'idle' | 'pending' | 'fulfilled' | 'rejected';
  url: string;
  status: number | null;
  latencyMs: number | null;
  output: string;
}

const ARCHITECTURE_CODE = `export async function fetchWithTelemetry(url, signal) {
  const startedAt = performance.now();
  const response = await fetch(url, { signal });
  const latencyMs = Math.round(performance.now() - startedAt);

  if (!response.ok) {
    throw new Error(\`HTTP \${response.status} (\${latencyMs}ms)\`);
  }

  const data = await response.json();
  return { data, status: response.status, latencyMs };
}`;

export function AboutView({ onNavigate }: AboutViewProps) {
  const [selectedEndpoint, setSelectedEndpoint] = useState<SandboxEndpoint>('weather');
  const [copiedCode, setCopiedCode] = useState(false);
  const [trace, setTrace] = useState<SandboxTrace>({
    state: 'idle',
    url: 'https://api.open-meteo.com/v1/forecast?latitude=37.7749&longitude=-122.4194&current=temperature_2m',
    status: null,
    latencyMs: null,
    output: '// Click "Dispatch Async Request" to observe Promise states in real time.',
  });

  const endpointMap: Record<SandboxEndpoint, { label: string; url: string; description: string }> = {
    weather: {
      label: 'Open-Meteo Weather (200 OK)',
      url: 'https://api.open-meteo.com/v1/forecast?latitude=37.7749&longitude=-122.4194&current=temperature_2m,wind_speed_10m',
      description: 'Valid JSON telemetry endpoint returning San Francisco current conditions.',
    },
    characters: {
      label: 'Rick & Morty API (200 OK)',
      url: 'https://rickandmortyapi.com/api/character/1',
      description: 'Single resource REST endpoint returning Rick Sanchez JSON record.',
    },
    'not-found': {
      label: 'Error Boundary Test (404)',
      url: 'https://rickandmortyapi.com/api/character/999999',
      description: 'Tests non-OK HTTP status handling when a resource ID does not exist.',
    },
  };

  const runSandboxFetch = async (target: SandboxEndpoint) => {
    const info = endpointMap[target];
    setSelectedEndpoint(target);
    setTrace({
      state: 'pending',
      url: info.url,
      status: null,
      latencyMs: null,
      output: '// Promise state: <pending> — awaiting network response...',
    });

    const startedAt = performance.now();
    try {
      const res = await fetch(info.url);
      const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
      const body = await res.json();

      if (!res.ok) {
        setTrace({
          state: 'rejected',
          url: info.url,
          status: res.status,
          latencyMs,
          output: JSON.stringify(
            {
              handledBy: 'if (!res.ok) throw new Error(...)',
              status: res.status,
              latencyMs,
              responseBody: body,
            },
            null,
            2
          ),
        });
        return;
      }

      setTrace({
        state: 'fulfilled',
        url: info.url,
        status: res.status,
        latencyMs,
        output: JSON.stringify(body, null, 2),
      });
    } catch (err) {
      const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
      setTrace({
        state: 'rejected',
        url: info.url,
        status: 0,
        latencyMs,
        output: JSON.stringify(
          {
            handledBy: 'catch (error)',
            error: err instanceof Error ? err.message : 'Network error',
            latencyMs,
          },
          null,
          2
        ),
      });
    }
  };

  const handleCopyArchitecture = async () => {
    try {
      await navigator.clipboard.writeText(ARCHITECTURE_CODE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="bg-light-surface min-h-full">
      {/* Header */}
      <section className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-12">
          <div className="flex flex-col gap-3 max-w-3xl">
            <div className="flex items-center gap-2 text-label-sm font-label text-light-on-surface-variant">
              <span>API Explorer</span>
              <span aria-hidden="true">/</span>
              <span className="text-light-secondary">Architecture & How It Works</span>
            </div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
              Built for Asynchronous Clarity
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Every view in API Explorer uses non-blocking <code className="font-mono text-mono-sm text-light-primary">fetch()</code> calls, <code className="font-mono text-mono-sm text-light-primary">AbortController</code> cancellation, and explicit HTTP status verification so the UI remains responsive across pending, fulfilled, and error states.
            </p>
          </div>

          {/* 3-Step Flow */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
              <span className="font-mono text-mono-sm text-light-secondary">01. Dispatch</span>
              <h2 className="font-headline text-title-lg text-light-primary">Non-Blocking Fetch</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Requests run off the main render loop while an <code className="font-mono text-mono-sm text-light-primary">AbortController</code> cancels stale queries when users switch cities or filters rapidly.
              </p>
            </div>
            <div className="p-6 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
              <span className="font-mono text-mono-sm text-light-secondary">02. Validate</span>
              <h2 className="font-headline text-title-lg text-light-primary">Status & Boundary Check</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Unlike network failures, 404 or 500 HTTP responses resolve the Promise. Checking <code className="font-mono text-mono-sm text-light-primary">response.ok</code> routes them cleanly to empty or retry states.
              </p>
            </div>
            <div className="p-6 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
              <span className="font-mono text-mono-sm text-light-secondary">03. Render</span>
              <h2 className="font-headline text-title-lg text-light-primary">Structured Telemetry</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Parsed JSON payloads drive both visual telemetry cards and live raw payload inspectors with exact round-trip latency measurements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live Promise Lifecycle Sandbox */}
      <section className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-12 flex flex-col gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-light-primary">
              Promise Lifecycle Workbench
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Select a live endpoint scenario below to watch how <code className="font-mono text-mono-sm text-light-primary">async/await</code> handles both valid payloads and HTTP error boundaries.
            </p>
            <div className="flex flex-col gap-3">
              {(Object.keys(endpointMap) as SandboxEndpoint[]).map((key) => {
                const item = endpointMap[key];
                const isSelected = selectedEndpoint === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => runSandboxFetch(key)}
                    className={`text-left p-4 rounded-lg bg-light-surface-container-lowest transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-2 border-light-secondary shadow-sm'
                        : 'border border-light-outline-variant hover:border-light-secondary'
                    }`}
                  >
                    <p className="font-body text-title-md text-light-primary">{item.label}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col rounded-lg bg-light-primary text-light-on-primary border border-light-primary-container shadow-md overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-light-primary-container border-b border-light-on-primary-container/20">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-title-md text-light-inverse-primary" aria-hidden="true">
                  terminal
                </span>
                <span className="font-mono text-mono-sm">
                  State: {trace.state.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-mono-sm text-light-inverse-primary tabular-nums">
                  {trace.status !== null
                    ? `HTTP ${trace.status} · ${trace.latencyMs}ms`
                    : 'Ready'}
                </span>
                <button
                  type="button"
                  onClick={() => runSandboxFetch(selectedEndpoint)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-secondary text-light-on-secondary hover:bg-light-secondary-container transition-colors font-label text-label-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    play_arrow
                  </span>
                  <span>Dispatch Async Request</span>
                </button>
              </div>
            </div>
            <div className="px-5 py-2.5 border-b border-light-on-primary-container/20 font-mono text-mono-sm text-light-inverse-primary truncate">
              GET {trace.url}
            </div>
            <pre className="flex-1 p-5 font-mono text-mono-sm overflow-x-auto max-h-80 leading-relaxed tabular-nums">
              {trace.output}
            </pre>
          </div>
        </div>

        {/* Source Inspection Section (#site-footer target from Stitch Nav) */}
        <div
          id="site-footer"
          className="p-6 md:p-8 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-light-primary">
                Source Architecture & Telemetry Helper
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Core wrapper powering the Home inspector, Weather Explorer, and Characters Directory.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopyArchitecture}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-light-primary hover:border-light-secondary font-label text-label-md transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {copiedCode ? 'check' : 'content_copy'}
                </span>
                <span>{copiedCode ? 'Copied Snippet' : 'Copy Source Helper'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-secondary text-light-on-secondary hover:bg-light-secondary-container font-label text-label-md transition-colors cursor-pointer"
              >
                <span>Open Weather Explorer</span>
              </button>
            </div>
          </div>

          <pre className="p-5 rounded-md bg-light-primary text-light-on-primary font-mono text-mono-sm overflow-x-auto leading-relaxed">
            {ARCHITECTURE_CODE}
          </pre>
        </div>
      </section>
    </div>
  );
}
