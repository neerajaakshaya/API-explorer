import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  describeWeatherCode,
  fetchWeatherForecast,
  PRESET_CITIES,
  searchGeocodingCities,
} from '../services/api';
import type { CityLocation, WeatherForecastResponse } from '../types/api';

export function WeatherView() {
  const [selectedCity, setSelectedCity] = useState<CityLocation>(PRESET_CITIES[0]);
  const [unit, setUnit] = useState<'celsius' | 'fahrenheit'>('celsius');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  const [forecast, setForecast] = useState<WeatherForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [requestUrl, setRequestUrl] = useState('');
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const loadForecast = useCallback(
    async (city: CityLocation, targetUnit: 'celsius' | 'fahrenheit') => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetchWeatherForecast(city, targetUnit, controller.signal);
        setForecast(res.forecast);
        setLatencyMs(res.latencyMs);
        setRequestUrl(res.requestUrl);
        setHttpStatus(res.status);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load weather telemetry.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    loadForecast(selectedCity, unit);
    return () => abortRef.current?.abort();
  }, [selectedCity, unit, loadForecast]);

  const handleCitySearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchMessage(null);
      return;
    }

    setSearching(true);
    setSearchMessage(null);
    try {
      const { cities } = await searchGeocodingCities(trimmed);
      setSearchResults(cities);
      if (cities.length === 0) {
        setSearchMessage(`No coordinates found for "${trimmed}". Try another city name.`);
      }
    } catch (err) {
      setSearchMessage(err instanceof Error ? err.message : 'Geocoding lookup failed.');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectCity = (city: CityLocation) => {
    setSelectedCity(city);
    setSearchResults([]);
    setSearchMessage(null);
    setSearchQuery('');
  };

  const handleCopyJson = async () => {
    if (!forecast) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(forecast, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setCopiedJson(false);
    }
  };

  const tempSymbol = unit === 'celsius' ? '°C' : '°F';
  const windSymbol = unit === 'celsius' ? 'km/h' : 'mph';

  const currentInfo = forecast
    ? describeWeatherCode(forecast.current.weather_code, forecast.current.is_day)
    : null;

  const nextTwelveHours = forecast
    ? forecast.hourly.time.slice(0, 12).map((iso, idx) => ({
        label: new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        temp: forecast.hourly.temperature_2m[idx],
        precip: forecast.hourly.precipitation_probability[idx] ?? 0,
      }))
    : [];

  const minHourly = nextTwelveHours.length
    ? Math.min(...nextTwelveHours.map((h) => h.temp))
    : 0;
  const maxHourly = nextTwelveHours.length
    ? Math.max(...nextTwelveHours.map((h) => h.temp))
    : 1;
  const hourlyRange = Math.max(1, maxHourly - minHourly);

  return (
    <div className="bg-light-surface min-h-full">
      {/* Top Header Strip */}
      <section className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-label-sm font-label text-light-on-surface-variant">
                <span>API Explorer</span>
                <span aria-hidden="true">/</span>
                <span className="text-light-secondary">Weather Telemetry</span>
              </div>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
                Weather Telemetry Explorer
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
                Live atmospheric forecasts, geocoding resolution, and 7-day meteorological telemetry fetched directly from Open-Meteo REST endpoints.
              </p>
            </div>

            {/* Controls: Unit Switcher & Payload Inspector Toggle */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div
                role="group"
                aria-label="Measurement units"
                className="inline-flex p-1 rounded bg-light-surface-container-low border border-light-outline-variant"
              >
                <button
                  type="button"
                  onClick={() => setUnit('celsius')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                    unit === 'celsius'
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Metric (°C · km/h)
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('fahrenheit')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                    unit === 'fahrenheit'
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Imperial (°F · mph)
                </button>
              </div>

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

          {/* Search & Preset Cities */}
          <div className="mt-6 pt-6 border-t border-light-outline-variant flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <form onSubmit={handleCitySearch} className="relative flex-1 max-w-md flex items-center gap-2">
              <div className="relative flex-1">
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city (e.g. Zurich, Seoul, Austin)..."
                  aria-label="Search city name"
                  className="w-full pl-10 pr-4 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-primary placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-secondary focus:border-light-secondary"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-secondary-container disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {searching ? 'Searching...' : 'Locate'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant mr-1">
                Presets:
              </span>
              {PRESET_CITIES.map((city) => {
                const isSelected =
                  city.name === selectedCity.name && city.latitude === selectedCity.latitude;
                return (
                  <button
                    key={`${city.name}-${city.latitude}`}
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    className={`px-3 py-1.5 rounded font-label text-label-sm border transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-light-secondary text-light-on-secondary border-light-secondary'
                        : 'bg-light-surface-container-low text-light-primary border-light-outline-variant hover:border-light-secondary'
                    }`}
                  >
                    {city.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Geocoding Search Results */}
          {(searchResults.length > 0 || searchMessage) && (
            <div className="mt-4 p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
              {searchMessage ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">{searchMessage}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-primary">
                      Geocoding Matches
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchResults([])}
                      className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {searchResults.map((city, index) => (
                      <button
                        key={`${city.name}-${city.latitude}-${city.longitude}-${index}`}
                        type="button"
                        onClick={() => handleSelectCity(city)}
                        className="flex items-center justify-between gap-2 p-3 rounded bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-secondary text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-body text-title-md text-light-primary truncate">
                            {city.name}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                            {[city.admin1, city.country].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <span className="font-mono text-mono-sm text-light-secondary shrink-0 tabular-nums">
                          {city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Main Weather Body */}
      <section className="max-w-7xl mx-auto px-gutter-lg md:px-gutter-xl py-8 flex flex-col gap-6">
        {/* Live Telemetry Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-light-primary text-light-on-primary">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container shrink-0">
              GET
            </span>
            <span className="font-mono text-mono-sm truncate">
              {requestUrl || 'https://api.open-meteo.com/v1/forecast'}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-mono-sm text-light-inverse-primary tabular-nums">
              {loading
                ? 'PENDING'
                : error
                  ? 'ERR'
                  : `${httpStatus ?? 200} OK · ${latencyMs ?? 0}ms`}
            </span>
            <button
              type="button"
              onClick={() => loadForecast(selectedCity, unit)}
              disabled={loading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary-container text-light-on-primary border border-light-on-primary-container/30 hover:bg-light-secondary disabled:opacity-60 transition-colors font-label text-label-sm cursor-pointer"
            >
              <span
                className={`material-symbols-outlined text-label-lg ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                refresh
              </span>
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Collapsible JSON Payload Drawer */}
        {showJson && (
          <div className="rounded-lg bg-light-primary text-light-on-primary border border-light-primary-container shadow-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-light-primary-container border-b border-light-on-primary-container/20">
              <span className="font-mono text-mono-sm">Live Response Payload</span>
              <button
                type="button"
                onClick={handleCopyJson}
                disabled={!forecast}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-primary text-light-on-primary border border-light-on-primary-container/30 hover:bg-light-secondary font-label text-label-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                  {copiedJson ? 'check' : 'content_copy'}
                </span>
                <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <pre className="p-5 font-mono text-mono-sm overflow-x-auto max-h-80 leading-relaxed tabular-nums">
              {forecast ? JSON.stringify(forecast, null, 2) : '// No payload loaded yet'}
            </pre>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
            <div className="lg:col-span-5 h-72 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
            <div className="lg:col-span-7 h-72 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="p-8 rounded-lg bg-light-surface-container-lowest border border-light-error flex flex-col items-start gap-4">
            <div className="flex items-center gap-2 text-light-error">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                error
              </span>
              <h2 className="font-headline text-title-lg">Failed to Fetch Weather Telemetry</h2>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">{error}</p>
            <button
              type="button"
              onClick={() => loadForecast(selectedCity, unit)}
              className="px-4 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
            >
              Retry Fetch
            </button>
          </div>
        )}

        {/* Populated Weather Data */}
        {!loading && !error && forecast && currentInfo && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Current Conditions Hero Card */}
              <div className="lg:col-span-5 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-mono-sm text-light-secondary tabular-nums">
                      {forecast.latitude.toFixed(2)}°N, {forecast.longitude.toFixed(2)}°E · {forecast.timezone}
                    </p>
                    <h2 className="font-headline text-headline-md text-light-primary mt-1">
                      {selectedCity.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {[selectedCity.admin1, selectedCity.country].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-light-surface-container-low text-light-secondary shrink-0">
                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                      {currentInfo.icon}
                    </span>
                  </span>
                </div>

                <div className="flex items-baseline gap-4">
                  <span className="font-headline text-display-lg text-light-primary tabular-nums">
                    {Math.round(forecast.current.temperature_2m)}
                    {tempSymbol}
                  </span>
                  <span className="font-body text-title-md text-light-on-surface-variant">
                    {currentInfo.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-light-outline-variant">
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Feels Like</p>
                    <p className="font-mono text-title-md text-light-primary tabular-nums mt-0.5">
                      {forecast.current.apparent_temperature.toFixed(1)}
                      {tempSymbol}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Humidity</p>
                    <p className="font-mono text-title-md text-light-primary tabular-nums mt-0.5">
                      {forecast.current.relative_humidity_2m}%
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Wind Velocity</p>
                    <p className="font-mono text-title-md text-light-primary tabular-nums mt-0.5">
                      {forecast.current.wind_speed_10m.toFixed(1)} {windSymbol}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">Surface Pressure</p>
                    <p className="font-mono text-title-md text-light-primary tabular-nums mt-0.5">
                      {Math.round(forecast.current.surface_pressure)} hPa
                    </p>
                  </div>
                </div>
              </div>

              {/* Next 12 Hours Telemetry Series */}
              <div className="lg:col-span-7 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-headline text-title-lg text-light-primary">
                      12-Hour Temperature Trajectory
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Hourly observations and precipitation probability from <code className="font-mono text-mono-sm text-light-primary">hourly.temperature_2m</code>
                    </p>
                  </div>
                  <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                    {Math.round(minHourly)}–{Math.round(maxHourly)}
                    {tempSymbol}
                  </span>
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-44 pt-4">
                  {nextTwelveHours.map((slot) => {
                    const heightPct = Math.max(
                      18,
                      Math.round(((slot.temp - minHourly) / hourlyRange) * 100)
                    );
                    return (
                      <div key={slot.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                        <span className="font-mono text-label-sm text-light-primary tabular-nums">
                          {Math.round(slot.temp)}°
                        </span>
                        <div className="w-full flex-1 flex items-end bg-light-surface-container-low rounded-sm overflow-hidden">
                          <div
                            className="w-full bg-light-secondary rounded-sm transition-all duration-surface-enter"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                          {slot.label.slice(0, 2)}h
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 7-Day Daily Forecast Grid */}
            <div className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h3 className="font-headline text-title-lg text-light-primary">
                  7-Day Atmospheric Forecast
                </h3>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {forecast.daily.time.length} Days
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {forecast.daily.time.map((dateStr, idx) => {
                  const codeInfo = describeWeatherCode(forecast.daily.weather_code[idx]);
                  const dateObj = new Date(`${dateStr}T00:00:00`);
                  const dayLabel =
                    idx === 0
                      ? 'Today'
                      : dateObj.toLocaleDateString('en-US', { weekday: 'short' });
                  const shortDate = dateObj.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });
                  return (
                    <div
                      key={dateStr}
                      className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-label text-label-lg text-light-primary">{dayLabel}</p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {shortDate}
                          </p>
                        </div>
                        <span
                          className="material-symbols-outlined text-title-lg text-light-secondary"
                          aria-hidden="true"
                        >
                          {codeInfo.icon}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {codeInfo.label}
                      </p>
                      <div className="flex items-baseline justify-between pt-2 border-t border-light-outline-variant/60">
                        <span className="font-mono text-title-md text-light-primary tabular-nums">
                          {Math.round(forecast.daily.temperature_2m_max[idx])}°
                        </span>
                        <span className="font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                          Low {Math.round(forecast.daily.temperature_2m_min[idx])}°
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
