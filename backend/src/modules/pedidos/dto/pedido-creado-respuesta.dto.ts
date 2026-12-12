import { ApiProperty } from '@nestjs/swagger';
import { Pedido } from '../entities/pedido.entity';
import { DetallePedido } from '../entities/detalle-pedido.entity';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export class DetallePedidoRespuestaDto {
  @ApiProperty({ example: 1 })
  idProducto: number;

  @ApiProperty({ example: 'Teclado Mecánico RGB' })
  nombreProducto: string;

  @ApiProperty({ example: 240000 })
  precioUnitario: number;

  @ApiProperty({ example: 2 })
  cantidad: number;

  @ApiProperty({ example: 480000 })
  subtotal: number;

  constructor(detalle: DetallePedido) {
    this.idProducto = detalle.idProducto;
    this.nombreProducto = detalle.nombreProducto;
    this.precioUnitario = Number(detalle.precioUnitario);
    this.cantidad = detalle.cantidad;
    this.subtotal = Number(detalle.subtotal);
  }
}

export class PedidoCreadoRespuestaDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70' })
  codigoSolicitud: string;

  @ApiProperty({ enum: EstadoPedido, example: EstadoPedido.PENDIENTE })
  estado: EstadoPedido;

  @ApiProperty({ example: 480000 })
  total: number;

  @ApiProperty({ example: '2026-12-09T15:00:00.000Z' })
  fechaPedido: Date;

  @ApiProperty({ type: [DetallePedidoRespuestaDto] })
  detalles: DetallePedidoRespuestaDto[];

  constructor(pedido: Pedido) {
    this.id = pedido.id;
    this.codigoSolicitud = pedido.codigoSolicitud;
    this.estado = pedido.estado;
    this.total = Number(pedido.total);
    this.fechaPedido = pedido.fechaPedido;
    this.detalles = (pedido.detalles || []).map(
      (detalle) => new DetallePedidoRespuestaDto(detalle),
    );
  }

  static desdeEntidad(pedido: Pedido): PedidoCreadoRespuestaDto {
    return new PedidoCreadoRespuestaDto(pedido);
  }
}
