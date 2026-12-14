import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Publico } from '@modules/autenticacion/decorators/publico.decorator';
import { CrearPedidoDto } from '../dto/crear-pedido.dto';
import { PedidoCreadoRespuestaDto } from '../dto/pedido-creado-respuesta.dto';
import { PedidosService } from '../services/pedidos.service';

@ApiTags('Pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly servicioPedidos: PedidosService) {}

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
