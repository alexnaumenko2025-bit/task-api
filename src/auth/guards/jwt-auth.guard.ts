import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException();
    }

    request.user = { id: await this.verifySubject(token) };
    return true;
  }

  private extractBearerToken(header?: string): string | undefined {
    return header?.match(/^Bearer +(\S+)$/i)?.[1];
  }

  private async verifySubject(token: string): Promise<string> {
    let payload: Record<string, unknown>;
    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      // The reason stays internal and the token is never logged.
      throw new UnauthorizedException();
    }

    const { sub, exp } = payload;
    // jsonwebtoken accepts a token without exp. PostgreSQL text rejects NUL.
    if (
      typeof exp !== 'number' ||
      typeof sub !== 'string' ||
      sub.trim().length === 0 ||
      sub.includes('\u0000')
    ) {
      throw new UnauthorizedException();
    }

    return sub;
  }
}
