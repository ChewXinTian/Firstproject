'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ApiError,
  WeatherResponse,
  clearToken,
  fetchWeather,
  getToken,
  logout,
} from '@/lib/api';

interface LocationPreset {
  id: string;
  country: string;
  city: string;
  lat: number;
  lon: number;
}

const LOCATIONS: LocationPreset[] = [
  { id: 'my', country: 'Malaysia', city: 'Kuala Lumpur', lat: 3.139, lon: 101.6869 },
  { id: 'sg', country: 'Singapore', city: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { id: 'jp', country: 'Japan', city: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  { id: 'kr', country: 'South Korea', city: 'Seoul', lat: 37.5665, lon: 126.978 },
  { id: 'gb', country: 'United Kingdom', city: 'London', lat: 51.5072, lon: -0.1276 },
  { id: 'us', country: 'United States', city: 'New York', lat: 40.7128, lon: -74.006 },
  { id: 'au', country: 'Australia', city: 'Sydney', lat: -33.8688, lon: 151.2093 },
];

function getWeatherDescription(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1 || code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return `Condition code ${code}`;
}

function formatObservedTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function WeatherPage() {
  const router = useRouter();
  const [token, setTokenState] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(LOCATIONS[0].id);
  const [customMode, setCustomMode] = useState(false);
  const [lat, setLat] = useState(String(LOCATIONS[0].lat));
  const [lon, setLon] = useState(String(LOCATIONS[0].lon));
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedToken = getToken();
    if (!savedToken) {
      router.replace('/login');
      return;
    }
    setTokenState(savedToken);
  }, [router]);

  function handleSelectLocation(id: string) {
    setSelectedId(id);
    const found = LOCATIONS.find((loc) => loc.id === id);
    if (found) {
      setLat(String(found.lat));
      setLon(String(found.lon));
    }
  }

  async function runWeatherLookup(targetLat: number, targetLon: number) {
    if (!token) {
      router.replace('/login');
      return;
    }

    if (
      Number.isNaN(targetLat) ||
      Number.isNaN(targetLon) ||
      targetLat < -90 ||
      targetLat > 90 ||
      targetLon < -180 ||
      targetLon > 180
    ) {
      setError('Please enter valid coordinates (Latitude -90 to 90, Longitude -180 to 180).');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await fetchWeather(targetLat, targetLon, token);
      setWeather(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearToken();
        router.replace('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch weather');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await runWeatherLookup(Number(lat), Number(lon));
  }

  async function handleLogout() {
    if (token) {
      await logout(token);
    } else {
      clearToken();
    }
    router.replace('/login');
  }

  const activePreset = LOCATIONS.find((loc) => loc.id === selectedId) ?? LOCATIONS[0];

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center bg-gray-50 p-6 text-gray-900">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Weather Dashboard</h1>
          <p className="text-sm text-gray-500">Check live conditions by country</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs hover:bg-gray-100"
        >
          Log Out
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-6 space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <label htmlFor="country-select" className="text-sm font-medium text-gray-700">
            Country / Capital
          </label>
          <button
            type="button"
            onClick={() => setCustomMode((prev) => !prev)}
            className="text-xs font-medium text-gray-600 underline hover:text-gray-900"
          >
            {customMode ? 'Use country list' : 'Custom coordinates'}
          </button>
        </div>

        {!customMode ? (
          <select
            id="country-select"
            value={selectedId}
            onChange={(e) => handleSelectLocation(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-black focus:outline-none"
          >
            {LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.country} — {loc.city}
              </option>
            ))}
          </select>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Latitude</label>
              <input
                type="text"
                required
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
                placeholder="3.139"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Longitude</label>
              <input
                type="text"
                required
                value={lon}
                onChange={(e) => setLon(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
                placeholder="101.6869"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-gray-500">
            {customMode
              ? `Coords: ${lat || '—'}, ${lon || '—'}`
              : `${activePreset.city} (${activePreset.lat}, ${activePreset.lon})`}
          </span>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Check Weather'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {weather && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {customMode
                  ? `${weather.location.latitude}, ${weather.location.longitude}`
                  : `${activePreset.country} — ${activePreset.city}`}
              </h2>
              <p className="text-xs text-gray-500">
                Updated: {formatObservedTime(weather.observedAt)}
              </p>
            </div>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800">
              {getWeatherDescription(weather.weatherCode)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-gray-50 p-3.5">
              <div className="text-xs text-gray-500">Temperature</div>
              <div className="mt-1 text-xl font-bold text-gray-900">{weather.temperatureC}°C</div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3.5">
              <div className="text-xs text-gray-500">Humidity</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {weather.humidityPercent}%
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3.5">
              <div className="text-xs text-gray-500">Wind</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {weather.windSpeedKmh} km/h
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3.5">
              <div className="text-xs text-gray-500">Conditions</div>
              <div className="mt-1 text-sm font-semibold text-gray-900">
                {getWeatherDescription(weather.weatherCode)}
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-400">Signed in as {weather.requestedBy}</p>
        </section>
      )}
    </main>
  );
}