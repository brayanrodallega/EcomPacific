import { Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { ProductosService } from '../services/productos.service';
import { ProductoRespuestaDto } from '../dto/producto-respuesta.dto';
import { CrearProductoDto } from '../dto/crear-producto.dto';

type RequestWithUser = Request & { user: { rol: string } };

@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly servicioProductos: ProductosService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Crear producto e inventario inicial (ADMIN o VENDEDOR)' })
  @ApiResponse({ status: 201, description: 'Producto creado', type: ProductoRespuestaDto })
  async crear(@Body() body: CrearProductoDto, @Req() request: RequestWithUser): Promise<ProductoRespuestaDto> {
    if (!['ADMIN', 'VENDEDOR'].includes(request.user.rol)) {
      throw new ForbiddenException('No tienes permisos para crear productos');
    }
    return this.servicioProductos.crear(body);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener catálogo de productos activos' })
  @ApiResponse({
    status: 200,
    description: 'Lista de productos activos',
    type: [ProductoRespuestaDto],
  })
  async obtenerTodos(): Promise<ProductoRespuestaDto[]> {
    return this.servicioProductos.obtenerTodos();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener producto por ID' })
  @ApiResponse({ status: 200, description: 'Producto encontrado', type: ProductoRespuestaDto })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  async buscarPorId(@Param('id', ParseIntPipe) id: number): Promise<ProductoRespuestaDto> {
    return this.servicioProductos.buscarPorId(id);
  }
}

