import type {
  ApiTargetKey,
  CharactersApiResponse,
  CityLocation,
  InspectorResult,
  WeatherForecastResponse,
} from '../types/api';

export const HERO_ILLUSTRATION_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDDLC086_T3eAzEuvjeHQUAnZtTZYjfW18_62aOILfKnhqpgVtILKkcDYb8O4qE1rk00vkzE6iasYyn_4p2FbGdCf7QQgEnPR1OxSOrkux_QTJ3BMMbfNt0o6D7jdMhjl94OOj0-0-PVxUusVnTCYbB8vcoTPf4RzvSRknuMXQZI9CtqNKrlOLPZqpJEO5J0-5vMTRLRnDWequKyc23ZNXzxQpz7bFeUVbYS9LGcEO-BcFuhBqvn2RHWdg';

export const PRESET_CITIES: CityLocation[] = [
  { name: 'San Francisco', admin1: 'California', country: 'United States', latitude: 37.7749, longitude: -122.4194 },
  { name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 },
  { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 },
  { name: 'New York', admin1: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006 },
  { name: 'Berlin', admin1: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405 },
];

export interface WeatherCodeInfo {
  label: string;
  icon: string;
}

export function describeWeatherCode(code: number, isDay = 1): WeatherCodeInfo {
  if (code === 0) return { label: 'Clear Sky', icon: isDay ? 'sunny' : 'clear_night' };
  if (code === 1) return { label: 'Mainly Clear', icon: isDay ? 'partly_cloudy_day' : 'partly_cloudy_night' };
  if (code === 2) return { label: 'Partly Cloudy', icon: isDay ? 'partly_cloudy_day' : 'partly_cloudy_night' };
  if (code === 3) return { label: 'Overcast', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Foggy', icon: 'foggy' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'grain' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: 'Rain', icon: 'rainy' };
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return { label: 'Snow', icon: 'weather_snowy' };
  if (code >= 95) return { label: 'Thunderstorm', icon: 'thunderstorm' };
  return { label: 'Variable Conditions', icon: 'partly_cloudy_day' };
}

export async function runLiveEndpointInspection(
  key: ApiTargetKey,
  signal?: AbortSignal
): Promise<InspectorResult> {
  const isWeather = key === 'weather';
  const fnName = isWeather ? 'async function fetchWeather()' : 'async function fetchCharacters()';
  const endpointDisplay = isWeather
    ? 'api.open-meteo.com/v1/forecast'
    : 'rickandmortyapi.com/api/character';
  const requestUrl = isWeather
    ? 'https://api.open-meteo.com/v1/forecast?latitude=37.7749&longitude=-122.4194&current=temperature_2m,wind_speed_10m,weather_code'
    : 'https://rickandmortyapi.com/api/character?page=1';

  const startedAt = performance.now();
  try {
    const res = await fetch(requestUrl, { signal });
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    if (!res.ok) {
      return {
        key,
        fnName,
        endpointDisplay,
        requestUrl,
        status: res.status,
        statusText: `${res.status} ${res.statusText || 'Error'}`.trim(),
        latencyMs,
        asyncState: 'rejected',
        payload: {
          endpoint: requestUrl,
          method: 'GET',
          status: res.status,
          asyncState: 'rejected',
          error: `HTTP ${res.status} returned from endpoint`,
        },
        errorMessage: `HTTP ${res.status}`,
      };
    }

    const raw = await res.json();
    if (isWeather) {
      const current = raw?.current ?? {};
      const condition = describeWeatherCode(Number(current.weather_code ?? 0)).label;
      return {
        key,
        fnName,
        endpointDisplay,
        requestUrl,
        status: res.status,
        statusText: `${res.status} OK`,
        latencyMs,
        asyncState: 'fulfilled',
        payload: {
          endpoint: 'https://api.open-meteo.com/v1/forecast',
          method: 'GET',
          status: res.status,
          asyncState: 'fulfilled',
          data: {
            location: 'San Francisco, CA',
            temperature_c: current.temperature_2m ?? null,
            wind_speed_kmh: current.wind_speed_10m ?? null,
            condition,
            observed_at: current.time ?? null,
          },
        },
      };
    }

    const results = Array.isArray(raw?.results)
      ? raw.results.slice(0, 3).map((item: Record<string, unknown>) => ({
          id: item.id,
          name: item.name,
          status: item.status,
          species: item.species,
        }))
      : [];

    return {
      key,
      fnName,
      endpointDisplay,
      requestUrl,
      status: res.status,
      statusText: `${res.status} OK`,
      latencyMs,
      asyncState: 'fulfilled',
      payload: {
        endpoint: 'https://rickandmortyapi.com/api/character',
        method: 'GET',
        status: res.status,
        asyncState: 'fulfilled',
        total_records: raw?.info?.count ?? results.length,
        results,
      },
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const message = err instanceof Error ? err.message : 'Network request failed';
    return {
      key,
      fnName,
      endpointDisplay,
      requestUrl,
      status: null,
      statusText: 'NETWORK ERR',
      latencyMs,
      asyncState: 'rejected',
      payload: {
        endpoint: requestUrl,
        method: 'GET',
        status: 0,
        asyncState: 'rejected',
        error: message,
      },
      errorMessage: message,
    };
  }
}

export async function searchGeocodingCities(
  query: string,
  signal?: AbortSignal
): Promise<{ cities: CityLocation[]; latencyMs: number; requestUrl: string }> {
  const trimmed = query.trim();
  const requestUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=6&language=en&format=json`;
  const startedAt = performance.now();
  const res = await fetch(requestUrl, { signal });
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
  if (!res.ok) {
    throw new Error(`Geocoding service responded with status ${res.status}`);
  }
  const data = await res.json();
  const results = Array.isArray(data?.results) ? data.results : [];
  const cities: CityLocation[] = results.map((item: Record<string, unknown>) => ({
    name: String(item.name ?? ''),
    country: String(item.country ?? ''),
    admin1: item.admin1 ? String(item.admin1) : undefined,
    latitude: Number(item.latitude),
    longitude: Number(item.longitude),
    timezone: item.timezone ? String(item.timezone) : undefined,
  }));
  return { cities, latencyMs, requestUrl };
}

export async function fetchWeatherForecast(
  location: CityLocation,
  unit: 'celsius' | 'fahrenheit',
  signal?: AbortSignal
): Promise<{
  forecast: WeatherForecastResponse;
  latencyMs: number;
  requestUrl: string;
  status: number;
}> {
  const tempUnit = unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
  const windUnit = unit === 'fahrenheit' ? 'mph' : 'kmh';
  const requestUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,is_day` +
    `&hourly=temperature_2m,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
    `&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&timezone=auto&forecast_days=7`;

  const startedAt = performance.now();
  const res = await fetch(requestUrl, { signal });
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
  if (!res.ok) {
    throw new Error(`Forecast API responded with status ${res.status}`);
  }
  const forecast = (await res.json()) as WeatherForecastResponse;
  return { forecast, latencyMs, requestUrl, status: res.status };
}

export async function fetchCharactersDirectory(
  params: {
    page: number;
    name: string;
    status: string;
    species: string;
  },
  signal?: AbortSignal
): Promise<{
  data: CharactersApiResponse | null;
  empty: boolean;
  latencyMs: number;
  requestUrl: string;
  status: number;
}> {
  const search = new URLSearchParams();
  search.set('page', String(params.page));
  if (params.name.trim()) search.set('name', params.name.trim());
  if (params.status !== 'all') search.set('status', params.status);
  if (params.species !== 'all') search.set('species', params.species);

  const requestUrl = `https://rickandmortyapi.com/api/character?${search.toString()}`;
  const startedAt = performance.now();
  const res = await fetch(requestUrl, { signal });
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));

  if (res.status === 404) {
    return {
      data: null,
      empty: true,
      latencyMs,
      requestUrl,
      status: 404,
    };
  }
  if (!res.ok) {
    throw new Error(`Characters API responded with status ${res.status}`);
  }
  const data = (await res.json()) as CharactersApiResponse;
  return {
    data,
    empty: false,
    latencyMs,
    requestUrl,
    status: res.status,
  };
}
