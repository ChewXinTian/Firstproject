const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export interface WeatherResponse {
  requestedBy: string;
  location: {
    latitude: number;
    longitude: number;
  };
  observedAt: string;
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  weatherCode: number;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const msg = (data as { message?: unknown }).message;
    if (Array.isArray(msg)) {
      return msg.map(String).join(', ');
    }
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  return fallback;
}

async function postJson(
  path: string,
  body: Record<string, unknown>,
  fallbackError: string,
  token?: string,
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Cannot reach API at ${API_URL}. Check that NestJS is running and CORS is enabled.`,
      0,
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(extractErrorMessage(data, fallbackError), res.status);
  }

  return data;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

export function setToken(token: string) {
  localStorage.setItem('accessToken', token);
}

export function clearToken() {
  localStorage.removeItem('accessToken');
}

export async function login(email: string, password: string): Promise<string> {
  const data = (await postJson(
    '/auth/login',
    { email, password },
    'Login failed',
  )) as { accessToken?: string; access_token?: string };

  const token = data.accessToken ?? data.access_token;
  if (!token) {
    throw new ApiError('No access token returned by server', 500);
  }

  setToken(token);
  return token;
}

export async function register(email: string, password: string): Promise<void> {
  await postJson('/auth/register', { email, password }, 'Registration failed');
}

export async function logout(token: string): Promise<void> {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Ignore network errors on logout and still clear local token
  } finally {
    clearToken();
  }
}

export async function fetchWeather(
  lat: number,
  lon: number,
  token: string,
): Promise<WeatherResponse> {
  let res: Response;
  try {
    res = await fetch(
      `${API_URL}/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
  } catch {
    throw new ApiError(
      `Cannot reach API at ${API_URL}. Check that NestJS is running and CORS is enabled.`,
      0,
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, `Request failed (${res.status})`),
      res.status,
    );
  }

  return data as WeatherResponse;
}