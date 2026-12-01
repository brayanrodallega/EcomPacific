import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AutenticacionService } from '../services/autenticacion.service';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import {
  SesionRespuestaDto,
  TokensRespuestaDto,
  UsuarioSesionDto,
} from '../dto/sesion-respuesta.dto';
import { Publico } from '../decorators/publico.decorator';
import { Roles } from '../decorators/roles.decorator';
import { UsuarioActual } from '../decorators/usuario-actual.decorator';
import { RolUsuario } from '../entities/usuario.entity';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@ApiTags('Autenticación')
@Controller('auth')
export class AutenticacionController {
  constructor(private readonly servicioAutenticacion: AutenticacionService) {}

  @Publico()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiResponse({
    status: 200,
    description: 'Sesión iniciada correctamente',
    type: SesionRespuestaDto,
  })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  async iniciarSesion(@Body() dto: LoginDto): Promise<SesionRespuestaDto> {
    return this.servicioAutenticacion.iniciarSesion(dto);
  }

  @Publico()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar el token de acceso' })
  @ApiResponse({
    status: 200,
    description: 'Tokens renovados',
    type: TokensRespuestaDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Token de refresco inválido o expirado',
  })
  async renovarToken(@Body() dto: RefreshTokenDto): Promise<TokensRespuestaDto> {
    return this.servicioAutenticacion.renovarToken(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cerrar sesión' })
  @ApiResponse({ status: 200, description: 'Sesión cerrada correctamente' })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  async cerrarSesion(
    @UsuarioActual('sub') usuarioId: number,
  ): Promise<{ mensaje: string }> {
    await this.servicioAutenticacion.cerrarSesion(usuarioId);
    return { mensaje: 'Sesión cerrada correctamente' };
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener el perfil del usuario autenticado' })
  @ApiResponse({
    status: 200,
    description: 'Perfil del usuario',
    type: UsuarioSesionDto,
  })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  async obtenerPerfil(
    @UsuarioActual('sub') usuarioId: number,
  ): Promise<UsuarioSesionDto> {
    return this.servicioAutenticacion.obtenerPerfil(usuarioId);
  }

  @Get('admin/verificacion')
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verificar el acceso administrativo' })
  @ApiResponse({ status: 200, description: 'Acceso administrativo autorizado' })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  @ApiResponse({ status: 403, description: 'El usuario no es administrador' })
  async verificarAccesoAdministrativo(
    @UsuarioActual() usuario: JwtPayload,
  ): Promise<{ mensaje: string; usuario: JwtPayload }> {
    return {
      mensaje: 'Acceso administrativo autorizado',
      usuario,
    };
  }
}
