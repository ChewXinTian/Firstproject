 import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { WeatherService } from './weather.service.js';

@Controller('weather')
@UseGuards(JwtAuthGuard)
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Get()
  async getWeather(
    @Query('lat') latParam: string,
    @Query('lon') lonParam: string,
    @Req() req: { user?: { email?: string } },
  ) {
    const latitude = Number(latParam);
    const longitude = Number(lonParam);

    if (
      !latParam ||
      !lonParam ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw new BadRequestException(
        'Valid numeric lat (-90..90) and lon (-180..180) query params are required',
      );
    }

    return this.weatherService.getCurrentWeather(
      latitude,
      longitude,
      req.user?.email ?? 'unknown',
    );
  }
}