import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Roles } from '@modules/autenticacion/decorators/roles.decorator';
import { RolUsuario } from '@modules/autenticacion/entities/usuario.entity';
import {
  CategoriaResumen,
  CategoriasService,
} from '../services/categorias.service';

@ApiTags('Categorías')
@Controller('categorias')
@Roles(RolUsuario.ADMIN)
@ApiBearerAuth()
export class CategoriasController {
  constructor(private readonly servicioCategorias: CategoriasService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar las categorías para crear un producto' })
  @ApiResponse({ status: 200, description: 'Categorías disponibles' })
  @ApiResponse({ status: 401, description: 'Sesión inválida o expirada' })
  @ApiResponse({ status: 403, description: 'Se requiere el rol de administrador' })
  async obtenerTodas(): Promise<CategoriaResumen[]> {
    return this.servicioCategorias.obtenerTodas();
  }
}
