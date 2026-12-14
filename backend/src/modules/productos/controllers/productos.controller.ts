import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ProductosService } from '../services/productos.service';
import { ProductoRespuestaDto } from '../dto/producto-respuesta.dto';
import { FiltrosCatalogoDto } from '../dto/filtros-catalogo.dto';
import { ProductoDetalleRespuestaDto } from '../dto/producto-detalle-respuesta.dto';
import { CrearProductoDto } from '../dto/crear-producto.dto';
import { ActualizarProductoDto } from '../dto/actualizar-producto.dto';
import { ActualizarVisibilidadDto } from '../dto/actualizar-visibilidad.dto';
import { ActualizarExistenciasDto } from '../dto/actualizar-existencias.dto';
import { ProductoAdministrativoDto } from '../dto/producto-administrativo.dto';
import { Publico } from '@modules/autenticacion/decorators/publico.decorator';
import { Roles } from '@modules/autenticacion/decorators/roles.decorator';
import { RolUsuario } from '@modules/autenticacion/entities/usuario.entity';

@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly servicioProductos: ProductosService) {}

  @Publico()
  @Get()
  @ApiOperation({
    summary:
      'Obtener catálogo de productos activos con búsqueda y filtro por categoría',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de productos activos',
    type: [ProductoRespuestaDto],
  })
  async obtenerTodos(
    @Query() filtros: FiltrosCatalogoDto,
  ): Promise<ProductoRespuestaDto[]> {
    return this.servicioProductos.obtenerTodos(filtros);
  }

  @Get('admin')
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar productos activos e inactivos para administración' })
  @ApiResponse({ status: 200, description: 'Listado administrativo' })
  @ApiResponse({ status: 401, description: 'Sesión inválida o expirada' })
  @ApiResponse({ status: 403, description: 'Se requiere el rol de administrador' })
  async obtenerListadoAdministrativo() {
    return this.servicioProductos.obtenerListadoAdministrativo();
  }

  @Publico()
  @Get(':id')
  @ApiOperation({ summary: 'Obtener producto por ID' })
  @ApiResponse({
    status: 200,
    description: 'Producto encontrado',
    type: ProductoDetalleRespuestaDto,
  })
  @ApiResponse({ status: 404, description: 'Producto no encontrado o inactivo' })
  async buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ProductoDetalleRespuestaDto> {
    return this.servicioProductos.buscarPorId(id);
  }

  @Roles(RolUsuario.ADMIN)
  @Get(':id/detalle')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Obtener el detalle administrativo de un producto (activo o inactivo)',
  })
  @ApiResponse({
    status: 200,
    description: 'Producto encontrado, incluso si está inactivo',
    type: ProductoAdministrativoDto,
  })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  @ApiResponse({ status: 403, description: 'El usuario no es administrador' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  async obtenerDetalleAdministrativo(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ProductoAdministrativoDto> {
    return this.servicioProductos.buscarDetalleAdministrativo(id);
  }

  @Roles(RolUsuario.ADMIN)
  @Patch(':id/existencias')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ajustar las existencias de un producto (solo administradores)',
  })
  @ApiResponse({
    status: 200,
    description: 'Existencias actualizadas correctamente',
    type: ProductoAdministrativoDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  @ApiResponse({ status: 403, description: 'El usuario no es administrador' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  @ApiResponse({
    status: 409,
    description: 'Inventario inexistente o desactualizado desde la lectura',
  })
  async ajustarExistencias(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarExistenciasDto,
  ): Promise<ProductoAdministrativoDto> {
    return this.servicioProductos.ajustarExistencias(id, dto);
  }

  @Roles(RolUsuario.ADMIN)
  @Patch(':id/visibilidad')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Activar o desactivar la visibilidad de un producto (solo administradores)',
  })
  @ApiResponse({
    status: 200,
    description: 'Visibilidad actualizada correctamente',
    type: ProductoAdministrativoDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  @ApiResponse({ status: 403, description: 'El usuario no es administrador' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  async cambiarVisibilidad(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarVisibilidadDto,
  ): Promise<ProductoAdministrativoDto> {
    return this.servicioProductos.cambiarVisibilidad(id, dto);
  }

  @Roles(RolUsuario.ADMIN)
  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar parcialmente un producto (solo administradores)',
  })
  @ApiResponse({
    status: 200,
    description: 'Producto actualizado correctamente',
    type: ProductoAdministrativoDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  @ApiResponse({ status: 403, description: 'El usuario no es administrador' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  @ApiResponse({ status: 409, description: 'Las existencias cambiaron desde la lectura' })
  async actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarProductoDto,
  ): Promise<ProductoAdministrativoDto> {
    return this.servicioProductos.actualizar(id, dto);
  }

  @Roles(RolUsuario.ADMIN)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear un producto (solo administradores)' })
  @ApiResponse({
    status: 201,
    description: 'Producto creado correctamente',
    type: ProductoDetalleRespuestaDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token inválido o expirado' })
  @ApiResponse({ status: 403, description: 'El usuario no es administrador' })
  async crear(
    @Body() dto: CrearProductoDto,
  ): Promise<ProductoDetalleRespuestaDto> {
    return this.servicioProductos.crear(dto);
  }
}
