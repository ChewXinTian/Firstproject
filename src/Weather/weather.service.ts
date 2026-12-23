 import {
  BadGatewayException,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class WeatherService {
  async getCurrentWeather(
    latitude: number,
    longitude: number,
    userEmail: string,
  ) {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
    );
    url.searchParams.set('timezone', 'auto');

    const res = await fetch(url);
    if (!res.ok) {
      throw new BadGatewayException('Failed to fetch weather from Open-Meteo');
    }

    const data = await res.json();
    const current = data?.current;

    if (!current) {
      throw new BadGatewayException('Unexpected Open-Meteo response format');
    }

    return {
      requestedBy: userEmail,
      location: {
        latitude: data.latitude ?? latitude,
        longitude: data.longitude ?? longitude,
      },
      observedAt: current.time,
      temperatureC: current.temperature_2m,
      humidityPercent: current.relative_humidity_2m,
      windSpeedKmh: current.wind_speed_10m,
      weatherCode: current.weather_code,
    };
  }
}