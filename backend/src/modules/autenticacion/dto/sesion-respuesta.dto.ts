import { ApiProperty } from '@nestjs/swagger';
import { RolUsuario } from '../entities/usuario.entity';

export class UsuarioSesionDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'admin@ecompacific.com' })
  email: string;

  @ApiProperty({ example: 'Administrador' })
  nombre: string;

  @ApiProperty({ enum: RolUsuario, example: RolUsuario.ADMIN })
  rol: RolUsuario;
}

export class SesionRespuestaDto {
  @ApiProperty({ description: 'Token de acceso (15 minutos por defecto)' })
  accessToken: string;

  @ApiProperty({ description: 'Token de refresco (7 días por defecto)' })
  refreshToken: string;

  @ApiProperty({ type: UsuarioSesionDto })
  usuario: UsuarioSesionDto;
}

export class TokensRespuestaDto {
  @ApiProperty({ description: 'Token de acceso (15 minutos por defecto)' })
  accessToken: string;

  @ApiProperty({ description: 'Token de refresco (7 días por defecto)' })
  refreshToken: string;
}
