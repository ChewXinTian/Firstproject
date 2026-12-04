import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';



interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
}

@Injectable()
export class AuthService {
  private readonly users = new Map<string, UserRecord>();
  private readonly revokedJtis = new Set<string>();

  constructor(private readonly jwtService: JwtService) {}

  async register(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    if (this.users.has(normalizedEmail)) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user: UserRecord = {
      id: randomUUID(),
      email: normalizedEmail,
      passwordHash,
    };

    this.users.set(normalizedEmail, user);

    return this.issueToken(user);
  }

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.users.get(normalizedEmail);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueToken(user);
  }

  logout(jti: string) {
    this.revokedJtis.add(jti);
    return { message: 'Logged out successfully' };
  }

  isTokenRevoked(jti: string): boolean {
    return this.revokedJtis.has(jti);
  }

  private async issueToken(user: UserRecord) {
    const jti = randomUUID();
    const payload = {
      sub: user.id,
      email: user.email,
      jti,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      user: {
        id: user.id,
        email: user.email,
      },
    };
  }
}