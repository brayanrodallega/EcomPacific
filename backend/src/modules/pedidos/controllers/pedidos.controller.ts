import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Publico } from '@modules/autenticacion/decorators/publico.decorator';
import { Roles } from '@modules/autenticacion/decorators/roles.decorator';
import { RolUsuario } from '@modules/autenticacion/entities/usuario.entity';
import { CrearPedidoDto } from '../dto/crear-pedido.dto';
import { PedidoCreadoRespuestaDto } from '../dto/pedido-creado-respuesta.dto';
import {
  PedidoAdministrativoDto,
  PedidoDetalleAdministrativoDto,
} from '../dto/pedido-administrativo.dto';
import { PedidosService } from '../services/pedidos.service';

@ApiTags('Pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly servicioPedidos: PedidosService) {}

  @Roles(RolUsuario.ADMIN)
  @Get()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar todos los pedidos, del más reciente al más antiguo',
  })
  @ApiResponse({
    status: 200,
    description:
      'Pedidos ordenados por fecha descendente, incluyendo datos de contacto',
    type: [PedidoAdministrativoDto],
  })
  @ApiResponse({ status: 401, description: 'Sesión inválida o expirada' })
  @ApiResponse({
    status: 403,
    description: 'Se requiere el rol de administrador',
  })
  async listar(): Promise<PedidoAdministrativoDto[]> {
    return this.servicioPedidos.listar();
  }

  @Roles(RolUsuario.ADMIN)
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener el detalle de un pedido con su historial de estados',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido con líneas, datos de contacto e historial',
    type: PedidoDetalleAdministrativoDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Se requiere el rol de administrador',
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  async obtenerDetalle(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PedidoDetalleAdministrativoDto> {
    return this.servicioPedidos.obtenerDetalle(id);
  }

  @Publico()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar un pedido contraentrega con precios y stock vigentes',
  })
  @ApiResponse({
    status: 201,
    description:
      'Pedido creado en estado pendiente, sin exponer los datos de contacto',
    type: PedidoCreadoRespuestaDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({
    status: 409,
    description: 'Producto inactivo o sin existencias suficientes',
  })
  async crear(
    @Body() dto: CrearPedidoDto,
  ): Promise<PedidoCreadoRespuestaDto> {
    return this.servicioPedidos.crear(dto);
  }
}
