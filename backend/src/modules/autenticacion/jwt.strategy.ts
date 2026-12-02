import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Config } from '@config/configuracion';
import { AuthService } from './auth.service';
import type { Request } from 'express';

const cookieExtractor = (request: { cookies?: Record<string, string>; headers: { cookie?: string } }) => {
  if (request.cookies?.ecompacific_session) return request.cookies.ecompacific_session;
  const cookie = request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith('ecompacific_session='));
  return cookie ? decodeURIComponent(cookie.slice('ecompacific_session='.length)) : null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly auth: AuthService) {
    super({ jwtFromRequest: ExtractJwt.fromExtractors([cookieExtractor]), ignoreExpiration: false, secretOrKey: Config.jwt.secret, passReqToCallback: true });
  }

  async validate(request: Request, payload: { sub: number }) {
    const token = cookieExtractor(request) ?? '';
    const user = await this.auth.validateSession(payload.sub, token);
    if (!user) throw new UnauthorizedException('Sesión inválida');
    return this.auth.publicUser(user);
  }
}
