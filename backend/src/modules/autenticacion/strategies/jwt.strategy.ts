import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Config } from '@config/configuracion';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { UsuarioRepository } from '../repositories/usuario.repository';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly repositorioUsuario: UsuarioRepository) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: Config.jwt.secret,
    });
  }

  async validate(payload: JwtPayload): Promise<JwtPayload> {
    if (payload.type === 'refresh') {
      throw new UnauthorizedException('Token de acceso inválido');
    }

    const usuario = await this.repositorioUsuario.buscarActivoPorId(payload.sub);

    if (!usuario) {
      throw new UnauthorizedException('Sesión no válida');
    }

    return {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      nombre: usuario.nombre,
    };
  }
}
