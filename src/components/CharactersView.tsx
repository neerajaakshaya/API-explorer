import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { fetchCharactersDirectory } from '../services/api';
import type { CharactersApiResponse, RickAndMortyCharacter } from '../types/api';

const STATUS_OPTIONS = ['all', 'alive', 'dead', 'unknown'] as const;
const SPECIES_OPTIONS = ['all', 'Human', 'Alien', 'Humanoid', 'Robot'] as const;

export function CharactersView() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');

  const [data, setData] = useState<CharactersApiResponse | null>(null);
  const [emptyResult, setEmptyResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [requestUrl, setRequestUrl] = useState('');
  const [httpStatus, setHttpStatus] = useState<number | null>(null);

  const [showJson, setShowJson] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState<RickAndMortyCharacter | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const abortRef = useRef<AbortController | null>(null);

  const loadCharacters = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setEmptyResult(false);

    try {
      const res = await fetchCharactersDirectory(
        {
          page,
          name: appliedSearch,
          status: statusFilter,
          species: speciesFilter,
        },
        controller.signal
      );
      setData(res.data);
      setEmptyResult(res.empty);
      setLatencyMs(res.latencyMs);
      setRequestUrl(res.requestUrl);
      setHttpStatus(res.status);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to fetch character catalog.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [page, appliedSearch, statusFilter, speciesFilter]);

  useEffect(() => {
    loadCharacters();
    return () => abortRef.current?.abort();
  }, [loadCharacters]);

  useEffect(() => {
    if (!selectedCharacter) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCharacter(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCharacter]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('all');
    setSpeciesFilter('all');
    setPage(1);
  };

  const getStatusBadgeClasses = (status: RickAndMortyCharacter['status']) => {
    if (status === 'Alive') return 'bg-success-container text-on-success-container';
    if (status === 'Dead') return 'bg-light-error-container text-light-on-error-container';
    return 'bg-light-surface-container text-light-on-surface-variant';
  };

  return (
    <div className="bg-light-surface min-h-full">
      {/* Header & Filter Bar */}
      <section className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-label-sm font-label text-light-on-surface-variant">
                <span>API Explorer</span>
                <span aria-hidden="true">/</span>
                <span className="text-light-secondary">Characters Directory</span>
              </div>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
                Characters Directory
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
                Paginated REST catalog with live query parameters, status filters, and full JSON record inspection from the Rick and Morty API.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {data?.info && (
                <span className="px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-primary tabular-nums">
                  {data.info.count} Total Records
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowJson((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded border font-label text-label-md transition-colors whitespace-nowrap cursor-pointer ${
                  showJson
                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                    : 'bg-light-surface-container-lowest text-light-primary border-light-outline-variant hover:border-light-secondary'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  data_object
                </span>
                <span>{showJson ? 'Hide JSON Payload' : 'Inspect JSON Payload'}</span>
              </button>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="mt-6 pt-6 border-t border-light-outline-variant flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Filter by character name (e.g. Rick, Summer)..."
                  aria-label="Filter characters by name"
                  className="w-full pl-10 pr-4 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-primary placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-secondary focus:border-light-secondary"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-secondary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Query
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4">
              {/* Status Segmented Control */}
              <div
                role="group"
                aria-label="Character status filter"
                className="inline-flex p-1 rounded bg-light-surface-container-low border border-light-outline-variant"
              >
                {STATUS_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setStatusFilter(status);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-sm font-label text-label-sm capitalize transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === status
                        ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-primary'
                    }`}
                  >
                    {status === 'all' ? 'All Status' : status}
                  </button>
                ))}
              </div>

              {/* Species Select */}
              <div className="flex items-center gap-2">
                <label htmlFor="species-select" className="font-label text-label-sm text-light-on-surface-variant">
                  Species:
                </label>
                <select
                  id="species-select"
                  value={speciesFilter}
                  onChange={(e) => {
                    setSpeciesFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-primary focus:outline-none focus:ring-2 focus:ring-light-secondary cursor-pointer"
                >
                  {SPECIES_OPTIONS.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp === 'all' ? 'All Species' : sp}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-8 flex flex-col gap-6">
        {/* Live Telemetry Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-light-primary text-light-on-primary">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container shrink-0">
              GET
            </span>
            <span className="font-mono text-mono-sm truncate">
              {requestUrl || 'https://rickandmortyapi.com/api/character'}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-mono-sm text-light-inverse-primary tabular-nums">
              {loading
                ? 'PENDING'
                : error
                  ? 'ERR'
                  : `${httpStatus ?? 200} ${emptyResult ? 'NOT FOUND' : 'OK'} · ${latencyMs ?? 0}ms`}
            </span>
            <button
              type="button"
              onClick={loadCharacters}
              disabled={loading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary-container text-light-on-primary border border-light-on-primary-container/30 hover:bg-light-secondary disabled:opacity-60 transition-colors font-label text-label-sm cursor-pointer"
            >
              <span
                className={`material-symbols-outlined text-label-lg ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                refresh
              </span>
              <span>Refetch</span>
            </button>
          </div>
        </div>

        {/* Collapsible JSON Inspector */}
        {showJson && (
          <div className="rounded-lg bg-light-primary text-light-on-primary border border-light-primary-container shadow-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-light-primary-container border-b border-light-on-primary-container/20">
              <span className="font-mono text-mono-sm">Live Response Payload</span>
              <span className="font-mono text-mono-sm text-light-inverse-primary tabular-nums">
                Page {page}
              </span>
            </div>
            <pre className="p-5 font-mono text-mono-sm overflow-x-auto max-h-80 leading-relaxed tabular-nums">
              {data ? JSON.stringify(data, null, 2) : '// No records returned for current query'}
            </pre>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="p-8 rounded-lg bg-light-surface-container-lowest border border-light-error flex flex-col items-start gap-4">
            <div className="flex items-center gap-2 text-light-error">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                error
              </span>
              <h2 className="font-headline text-title-lg">Failed to Fetch Characters</h2>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">{error}</p>
            <button
              type="button"
              onClick={loadCharacters}
              className="px-4 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
            >
              Retry Fetch
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && emptyResult && (
          <div className="p-10 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">
              person_search
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-md text-light-primary">
                No Matching Records Found
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                The endpoint returned HTTP 404 for your current name, status, or species query.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* Populated Character Cards */}
        {!loading && !error && data && !emptyResult && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.results.map((character) => (
                <button
                  key={character.id}
                  type="button"
                  onClick={() => setSelectedCharacter(character)}
                  className="text-left rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm hover:border-light-secondary hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-[transform,border-color,box-shadow] duration-state-change overflow-hidden flex flex-col cursor-pointer"
                >
                  <div className="aspect-square w-full bg-light-surface-container-low overflow-hidden border-b border-light-outline-variant">
                    {!failedImages[character.id] ? (
                      <img
                        src={character.image}
                        alt={character.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [character.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-light-primary text-light-on-primary p-4">
                        <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                          person
                        </span>
                        <span className="font-mono text-mono-sm mt-2">{character.name}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col gap-2.5 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-body text-title-md text-light-primary line-clamp-1">
                        {character.name}
                      </h2>
                      <span
                        className={`font-label text-label-sm px-2 py-0.5 rounded-full shrink-0 ${getStatusBadgeClasses(
                          character.status
                        )}`}
                      >
                        {character.status}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {character.species} · {character.gender}
                    </p>
                    <div className="mt-auto pt-2.5 border-t border-light-outline-variant/60 flex items-center justify-between gap-2">
                      <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {character.location.name}
                      </span>
                      <span className="font-mono text-mono-sm text-light-secondary shrink-0 tabular-nums">
                        #{character.id}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-light-outline-variant">
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                Page {page} of {data.info.pages} · Showing {data.results.length} records
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!data.info.prev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label text-label-md hover:border-light-secondary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_left
                  </span>
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={!data.info.next}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label text-label-md hover:border-light-secondary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>Next</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Character Record Detail Modal */}
      {selectedCharacter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="char-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-scrim/40 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCharacter(null);
          }}
        >
          <div className="w-full max-w-2xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-light-outline-variant">
              <div className="flex items-center gap-3">
                <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                  Record #{selectedCharacter.id}
                </span>
                <h2 id="char-modal-title" className="font-headline text-title-lg text-light-primary">
                  {selectedCharacter.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close character details"
                onClick={() => setSelectedCharacter(null)}
                className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <img
                  src={selectedCharacter.image}
                  alt={selectedCharacter.name}
                  referrerPolicy="no-referrer"
                  className="w-32 h-32 rounded-lg object-cover border border-light-outline-variant shrink-0"
                />
                <div className="grid grid-cols-2 gap-x-6 gap-y-3 flex-1 w-full">
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Status</p>
                    <p className="font-body text-title-md text-light-primary">{selectedCharacter.status}</p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Species</p>
                    <p className="font-body text-title-md text-light-primary">{selectedCharacter.species}</p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Origin</p>
                    <p className="font-body text-body-md text-light-primary">{selectedCharacter.origin.name}</p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Location</p>
                    <p className="font-body text-body-md text-light-primary">{selectedCharacter.location.name}</p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Episodes</p>
                    <p className="font-mono text-title-md text-light-primary tabular-nums">
                      {selectedCharacter.episode.length} appearances
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Gender</p>
                    <p className="font-body text-body-md text-light-primary">{selectedCharacter.gender}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant mb-2">
                  Raw JSON Record
                </p>
                <pre className="p-4 rounded-md bg-light-primary text-light-on-primary font-mono text-mono-sm overflow-x-auto max-h-60 leading-relaxed">
                  {JSON.stringify(selectedCharacter, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
