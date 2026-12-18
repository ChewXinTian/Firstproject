import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('Authentication (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('registers a user, logs in, accesses a protected route, and logs out', async () => {
    const credentials = {
      email: `e2e.${Date.now()}@example.com`,
      password: 'StrongPassword123!',
    };

    const registerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send(credentials);

    if (registerRes.status !== 201) {
      console.error('Register response:', registerRes.status, registerRes.body);
    }
    expect(registerRes.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(credentials);

    if (![200, 201].includes(loginResponse.status)) {
      console.error('Login response:', loginResponse.status, loginResponse.body);
    }
    expect([200, 201]).toContain(loginResponse.status);

    const accessToken =
      loginResponse.body.accessToken ?? loginResponse.body.access_token;

    const meResponse = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    if (meResponse.status !== 200) {
      console.error('/auth/me response:', meResponse.status, meResponse.body);
    }
    expect(meResponse.status).toBe(200);

    const logoutResponse = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);

    if (![200, 201, 204].includes(logoutResponse.status)) {
      console.error('Logout response:', logoutResponse.status, logoutResponse.body);
    }
    expect([200, 201, 204]).toContain(logoutResponse.status);
  });

  it('rejects /auth/me without a token with 401', async () => {
    const res = await request(app.getHttpServer()).get('/auth/me');

    expect(res.status).toBe(401);
  });

  it('rejects login with wrong password with 401', async () => {
    const email = `wrongpass.${Date.now()}@example.com`;

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'StrongPassword123!' })
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'WrongPassword123!' });

    expect(loginRes.status).toBe(401);
  });
});