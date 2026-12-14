import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { Config } from '@config/configuracion';
import { Usuario } from '../entities/usuario.entity';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { JwtPayload, ParTokens } from '../interfaces/jwt-payload.interface';
import {
  SesionRespuestaDto,
  UsuarioSesionDto,
} from '../dto/sesion-respuesta.dto';

const MAX_INTENTOS_FALLIDOS = 5;
const MINUTOS_BLOQUEO = 15;
const HASH_FICTICIO =
  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

@Injectable()
export class AutenticacionService {
  constructor(
    private readonly repositorioUsuario: UsuarioRepository,
    private readonly jwtService: JwtService,
  ) {}

  async iniciarSesion(dto: LoginDto): Promise<SesionRespuestaDto> {
    const usuario = await this.repositorioUsuario.buscarPorEmail(dto.email);

    if (!usuario) {
      await this.verificacionFicticia(dto.password);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.liberarBloqueoVencido(usuario);

    if (this.estaBloqueado(usuario)) {
      throw new UnauthorizedException(
        'Cuenta bloqueada temporalmente. Intente más tarde.',
      );
    }

    const contrasenaValida = await bcrypt.compare(
      dto.password,
      usuario.password,
    );

    if (!contrasenaValida) {
      await this.registrarIntentoFallido(usuario);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!usuario.activo) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.repositorioUsuario.reiniciarIntentos(usuario.id);

    const tokens = await this.generarTokens(usuario);
    await this.guardarRefreshToken(usuario.id, tokens.refreshToken);

    return {
      ...tokens,
      usuario: this.mapearUsuario(usuario),
    };
  }

  async renovarToken(dto: RefreshTokenDto): Promise<ParTokens> {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        dto.refreshToken,
        { secret: Config.jwt.refreshSecret },
      );
    } catch {
      throw new UnauthorizedException('Token de refresco inválido o expirado');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const usuario = await this.repositorioUsuario.buscarPorId(payload.sub);

    if (!usuario || !usuario.activo || !usuario.refreshToken) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const coincide =
      this.hashearRefreshToken(dto.refreshToken) === usuario.refreshToken;

    if (!coincide) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const tokens = await this.generarTokens(usuario);
    await this.guardarRefreshToken(usuario.id, tokens.refreshToken);

    return tokens;
  }

  async cerrarSesion(usuarioId: number): Promise<void> {
    await this.repositorioUsuario.actualizarRefreshToken(usuarioId, null);
  }

  async obtenerPerfil(usuarioId: number): Promise<UsuarioSesionDto> {
    const usuario = await this.repositorioUsuario.buscarActivoPorId(usuarioId);

    if (!usuario) {
      throw new UnauthorizedException('Sesión no válida');
    }

    return this.mapearUsuario(usuario);
  }

  private async generarTokens(usuario: Usuario): Promise<ParTokens> {
    const payload: JwtPayload = {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    const refreshToken = await this.jwtService.signAsync(
      { ...payload, type: 'refresh', jti: randomUUID() },
      {
        secret: Config.jwt.refreshSecret,
        // jsonwebtoken acepta cadenas tipo '7d'; el cast es solo por sus tipos.
        expiresIn: Config.jwt.refreshExpiresIn as unknown as number,
      },
    );

    return { accessToken, refreshToken };
  }

  private async guardarRefreshToken(
    usuarioId: number,
    refreshToken: string,
  ): Promise<void> {
    await this.repositorioUsuario.actualizarRefreshToken(
      usuarioId,
      this.hashearRefreshToken(refreshToken),
    );
  }

  private hashearRefreshToken(refreshToken: string): string {
    // El refresh token ya es aleatorio (jti), así que SHA-256 es suficiente.
    // bcrypt no sirve aquí: trunca la entrada a 72 bytes y los JWT comparten prefijo.
    return createHash('sha256').update(refreshToken).digest('hex');
  }

  private estaBloqueado(usuario: Usuario): boolean {
    return Boolean(
      usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date(),
    );
  }

  private async liberarBloqueoVencido(usuario: Usuario): Promise<void> {
    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta <= new Date()) {
      await this.repositorioUsuario.reiniciarIntentos(usuario.id);
      usuario.intentosLogin = 0;
      usuario.bloqueadoHasta = null;
    }
  }

  private async registrarIntentoFallido(usuario: Usuario): Promise<void> {
    const intentosLogin = usuario.intentosLogin + 1;
    const bloqueadoHasta =
      intentosLogin >= MAX_INTENTOS_FALLIDOS
        ? new Date(Date.now() + MINUTOS_BLOQUEO * 60 * 1000)
        : null;

    await this.repositorioUsuario.registrarIntentoFallido(usuario.id, {
      intentosLogin,
      ultimoLoginFallido: new Date(),
      bloqueadoHasta,
    });
  }

  private async verificacionFicticia(contrasena: string): Promise<void> {
    await bcrypt.compare(contrasena, HASH_FICTICIO);
  }

  private mapearUsuario(usuario: Usuario): UsuarioSesionDto {
    return {
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol,
    };
  }
}
