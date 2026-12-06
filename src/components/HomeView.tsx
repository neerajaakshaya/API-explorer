import { useCallback, useEffect, useRef, useState } from 'react';
import { HERO_ILLUSTRATION_URL, runLiveEndpointInspection } from '../services/api';
import type { ApiTargetKey, AppPage, InspectorResult } from '../types/api';

interface HomeViewProps {
  onNavigate: (page: AppPage, anchorId?: string) => void;
  onOpenDocs: () => void;
}

const INITIAL_WEATHER_RESULT: InspectorResult = {
  key: 'weather',
  fnName: 'async function fetchWeather()',
  endpointDisplay: 'api.open-meteo.com/v1/forecast',
  requestUrl:
    'https://api.open-meteo.com/v1/forecast?latitude=37.7749&longitude=-122.4194&current=temperature_2m,wind_speed_10m,weather_code',
  status: 200,
  statusText: '200 OK',
  latencyMs: 38,
  asyncState: 'fulfilled',
  payload: {
    endpoint: 'https://api.open-meteo.com/v1/forecast',
    method: 'GET',
    status: 200,
    asyncState: 'fulfilled',
    data: {
      location: 'San Francisco, CA',
      temperature_c: 18.4,
      wind_speed_kmh: 14.2,
      condition: 'Clear Sky',
    },
  },
};

export function HomeView({ onNavigate, onOpenDocs }: HomeViewProps) {
  const [activeKey, setActiveKey] = useState<ApiTargetKey>('weather');
  const [inspector, setInspector] = useState<InspectorResult>(INITIAL_WEATHER_RESULT);
  const [copiedJson, setCopiedJson] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const executeLiveFetch = useCallback(async (key: ApiTargetKey) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setActiveKey(key);
    const isWeather = key === 'weather';
    setInspector({
      key,
      fnName: isWeather ? 'async function fetchWeather()' : 'async function fetchCharacters()',
      endpointDisplay: isWeather
        ? 'api.open-meteo.com/v1/forecast'
        : 'rickandmortyapi.com/api/character',
      requestUrl: isWeather
        ? 'https://api.open-meteo.com/v1/forecast?latitude=37.7749&longitude=-122.4194&current=temperature_2m,wind_speed_10m,weather_code'
        : 'https://rickandmortyapi.com/api/character?page=1',
      status: null,
      statusText: 'PENDING',
      latencyMs: null,
      asyncState: 'pending',
      payload: null,
    });

    try {
      const result = await runLiveEndpointInspection(key, controller.signal);
      setInspector(result);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }, []);

  useEffect(() => {
    executeLiveFetch('weather');
    return () => abortRef.current?.abort();
  }, [executeLiveFetch]);

  const handleCopyJson = async () => {
    if (!inspector.payload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(inspector.payload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setCopiedJson(false);
    }
  };

  const scrollToModules = () => {
    const el = document.getElementById('explore-apis');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isPending = inspector.asyncState === 'pending';
  const isRejected = inspector.asyncState === 'rejected';

  return (
    <div id="home-top">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Copy, Status, CTAs */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              {/* Live Status Indicator */}
              <span
                id="connection-status-pill"
                role="status"
                className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-light-outline-variant ${
                  isRejected
                    ? 'bg-light-error-container text-light-on-error-container'
                    : 'bg-success-container text-on-success-container'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isRejected
                      ? 'bg-light-error'
                      : 'bg-success status-dot-live'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm">
                  {isPending
                    ? 'Fetching Live Endpoint'
                    : isRejected
                      ? 'Endpoint Unreachable'
                      : 'API Connection Active'}
                </span>
                <span className="font-mono text-mono-sm tabular-nums border-l border-light-outline-variant pl-2">
                  {inspector.latencyMs !== null ? `${inspector.latencyMs}ms` : '...'}
                </span>
              </span>

              {/* Hero Headline */}
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-primary tracking-tight text-balance">
                Explore Data. Fetch Asynchronously.
              </h1>

              {/* Hero Subtitle */}
              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                Discover real-time weather telemetry, character catalogs, and structured JSON payloads from public REST endpoints using clean, non-blocking asynchronous requests.
              </p>

              {/* Primary & Secondary CTA Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={scrollToModules}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-light-secondary text-light-on-secondary shadow-sm hover:bg-light-secondary-container hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary focus-visible:ring-offset-2 transition-[transform,background-color,box-shadow] duration-state-change ease-state-change cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    bolt
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">Explore APIs</span>
                </button>

                <button
                  id="open-docs-btn"
                  type="button"
                  onClick={onOpenDocs}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:border-light-secondary hover:text-light-secondary hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary focus-visible:ring-offset-2 transition-[transform,border-color,color] duration-state-change ease-state-change cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    menu_book
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">View Documentation</span>
                </button>
              </div>

              {/* Compact Async Stack Metadata */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-light-outline-variant w-full">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-title-md text-light-secondary" aria-hidden="true">
                    javascript
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Native <code className="font-mono text-mono-sm text-light-primary">fetch()</code>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-title-md text-light-secondary" aria-hidden="true">
                    data_object
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Live JSON Payloads
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-title-md text-light-secondary" aria-hidden="true">
                    verified
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Public REST Endpoints
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: API / Network Illustration + Telemetry Bar */}
            <div className="lg:col-span-6">
              <div className="relative rounded-xl bg-light-surface-container-low border border-light-outline-variant p-4 md:p-6 shadow-md">
                <div className="overflow-hidden rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
                  {!imgFailed ? (
                    <img
                      src={HERO_ILLUSTRATION_URL}
                      alt="Asynchronous API network architecture showing deep navy server nodes and electric blue data streams"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-auto object-cover aspect-[4/3]"
                    />
                  ) : (
                    <div className="w-full aspect-[4/3] bg-light-primary text-light-on-primary flex flex-col items-center justify-center p-8 text-center">
                      <span className="material-symbols-outlined text-[56px] text-light-inverse-primary mb-3" aria-hidden="true">
                        hub
                      </span>
                      <p className="font-headline text-title-lg">Asynchronous REST Topology</p>
                      <p className="font-mono text-mono-sm text-light-inverse-primary mt-1">
                        Client ⇄ Open-Meteo / Rick & Morty API
                      </p>
                    </div>
                  )}
                </div>

                {/* Live Async Telemetry Strip */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-light-primary text-light-on-primary">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container shrink-0">
                      GET
                    </span>
                    <span id="hero-endpoint-label" className="font-mono text-mono-sm truncate">
                      {inspector.endpointDisplay}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span id="hero-status-code" className="font-mono text-mono-sm text-light-inverse-primary tabular-nums">
                      {inspector.statusText}
                    </span>
                    <button
                      id="ping-api-btn"
                      type="button"
                      onClick={() => executeLiveFetch(activeKey)}
                      disabled={isPending}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary-container text-light-on-primary border border-light-on-primary-container/30 hover:bg-light-secondary disabled:opacity-60 transition-colors duration-state-change ease-state-change font-label text-label-sm cursor-pointer"
                    >
                      <span
                        className={`material-symbols-outlined text-label-lg ${isPending ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      >
                        refresh
                      </span>
                      <span>Test Fetch</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Async API Modules Section */}
      <section id="explore-apis" className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
              Interactive API Modules
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              Select a public endpoint to dispatch an asynchronous{' '}
              <code className="font-mono text-mono-sm text-light-primary">async/await</code> request and inspect the live response structure.
            </p>
          </div>
          <span
            role="status"
            className="inline-flex items-center gap-1.5 self-start md:self-auto px-3 py-1 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant"
          >
            <span className="font-mono text-mono-sm tabular-nums">2 Endpoints Ready</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Endpoint Cards (Left 5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Weather API Card */}
            <div
              id="weather-api"
              role="button"
              tabIndex={0}
              onClick={() => executeLiveFetch('weather')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  executeLiveFetch('weather');
                }
              }}
              className={`api-module-card flex flex-col gap-3 p-6 rounded-lg bg-light-surface-container-lowest shadow-sm hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-[transform,border-color,box-shadow] duration-state-change ease-state-change cursor-pointer ${
                activeKey === 'weather'
                  ? 'border-2 border-light-secondary'
                  : 'border border-light-outline-variant hover:border-light-secondary'
              }`}
            >
              <header className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container-low text-light-secondary shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      partly_cloudy_day
                    </span>
                  </span>
                  <div>
                    <h3 className="font-body text-title-md text-light-primary">Weather Telemetry</h3>
                    <p className="font-mono text-mono-sm text-light-secondary">GET /v1/forecast</p>
                  </div>
                </div>
                <span className="font-label text-label-sm px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container">
                  Live
                </span>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Query real-time atmospheric conditions, temperature, and wind velocity without blocking the main UI thread.
              </p>
              <div className="pt-2 border-t border-light-outline-variant/60 flex items-center justify-between">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  api.open-meteo.com
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('weather');
                  }}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-light-secondary hover:text-light-secondary-container cursor-pointer"
                >
                  <span>Open Weather Explorer</span>
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>

            {/* Characters API Card */}
            <div
              id="characters-api"
              role="button"
              tabIndex={0}
              onClick={() => executeLiveFetch('characters')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  executeLiveFetch('characters');
                }
              }}
              className={`api-module-card flex flex-col gap-3 p-6 rounded-lg bg-light-surface-container-lowest shadow-sm hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-[transform,border-color,box-shadow] duration-state-change ease-state-change cursor-pointer ${
                activeKey === 'characters'
                  ? 'border-2 border-light-secondary'
                  : 'border border-light-outline-variant hover:border-light-secondary'
              }`}
            >
              <header className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container-low text-light-primary shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      group
                    </span>
                  </span>
                  <div>
                    <h3 className="font-body text-title-md text-light-primary">Characters Directory</h3>
                    <p className="font-mono text-mono-sm text-light-secondary">GET /api/character</p>
                  </div>
                </div>
                <span className="font-label text-label-sm px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant">
                  REST
                </span>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Paginated character records with status filtering, origin metadata, and structured JSON array responses.
              </p>
              <div className="pt-2 border-t border-light-outline-variant/60 flex items-center justify-between">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  rickandmortyapi.com
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('characters');
                  }}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-light-secondary hover:text-light-secondary-container cursor-pointer"
                >
                  <span>Open Characters Explorer</span>
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Async Response Inspector (Right 7 cols) */}
          <div className="lg:col-span-7 flex flex-col rounded-lg bg-light-primary text-light-on-primary border border-light-primary-container shadow-md overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-light-primary-container border-b border-light-on-primary-container/20">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-title-md text-light-inverse-primary shrink-0" aria-hidden="true">
                  terminal
                </span>
                <span id="inspector-title" className="font-mono text-mono-sm text-light-on-primary truncate">
                  {inspector.fnName}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span id="inspector-latency" className="font-mono text-mono-sm text-light-inverse-primary tabular-nums">
                  {isPending
                    ? 'Fetching...'
                    : `${inspector.statusText}${inspector.latencyMs !== null ? ` · ${inspector.latencyMs}ms` : ''}`}
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  disabled={!inspector.payload}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-primary text-light-on-primary border border-light-on-primary-container/30 hover:bg-light-primary-container disabled:opacity-50 transition-colors duration-state-change font-label text-label-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    {copiedJson ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedJson ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  id="run-fetch-btn"
                  type="button"
                  onClick={() => executeLiveFetch(activeKey)}
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-secondary text-light-on-secondary hover:bg-light-secondary-container disabled:opacity-60 transition-colors duration-state-change ease-state-change font-label text-label-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    play_arrow
                  </span>
                  <span>Run Fetch</span>
                </button>
              </div>
            </div>
            <pre
              id="json-output"
              className="flex-1 p-5 font-mono text-mono-sm text-light-on-primary overflow-x-auto leading-relaxed tabular-nums min-h-[280px]"
            >
              {isPending
                ? '// Awaiting Promise resolution...'
                : JSON.stringify(inspector.payload, null, 2)}
            </pre>
          </div>
        </div>
      </section>

      {/* About / Architecture Strip */}
      <section id="about" className="border-t border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col gap-1.5 max-w-prose">
              <h2 className="font-headline text-headline-md text-light-primary">
                Built for Asynchronous Clarity
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                API Explorer demonstrates modern Promise resolution, loading state management, and clean error boundaries using asynchronous Fetch API patterns.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about', 'site-footer')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-light-surface-container-low text-light-primary border border-light-outline-variant hover:border-light-secondary hover:text-light-secondary transition-colors duration-state-change ease-state-change shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                code
              </span>
              <span className="font-label text-label-lg">Inspect Source Architecture</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
