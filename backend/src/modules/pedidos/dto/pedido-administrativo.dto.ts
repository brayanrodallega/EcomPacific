import { ApiProperty } from '@nestjs/swagger';
import { DetallePedidoRespuestaDto } from './pedido-creado-respuesta.dto';
import { Pedido } from '../entities/pedido.entity';
import { HistorialEstadoPedido } from '../entities/historial-estado-pedido.entity';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export class HistorialPedidoRespuestaDto {
  @ApiProperty({
    example: EstadoPedido.PENDIENTE,
    description: 'Estado anterior; null cuando se creó el pedido',
    nullable: true,
  })
  estadoAnterior: string | null;

  @ApiProperty({ example: EstadoPedido.CONFIRMADO })
  estadoNuevo: string;

  @ApiProperty({
    example: 3,
    description: 'Administrador que hizo el cambio; null para el registro inicial',
    nullable: true,
  })
  idUsuario: number | null;

  @ApiProperty({ example: '2026-12-09T15:00:00.000Z' })
  fechaCambio: Date;

  constructor(historial: HistorialEstadoPedido) {
    this.estadoAnterior = historial.estadoAnterior;
    this.estadoNuevo = historial.estadoNuevo;
    this.idUsuario = historial.idUsuario;
    this.fechaCambio = historial.fechaCambio;
  }
}

export class PedidoAdministrativoDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70' })
  codigoSolicitud: string;

  @ApiProperty({ example: 'Ana Pérez' })
  nombreComprador: string;

  @ApiProperty({ example: '3001234567' })
  telefonoComprador: string;

  @ApiProperty({ example: 480000 })
  total: number;

  @ApiProperty({ enum: EstadoPedido, example: EstadoPedido.PENDIENTE })
  estado: EstadoPedido;

  @ApiProperty({ example: '2026-12-09T15:00:00.000Z' })
  fechaPedido: Date;

  @ApiProperty({ example: '2026-12-09T15:05:00.000Z' })
  fechaActualizacion: Date;

  constructor(pedido: Pedido) {
    this.id = pedido.id;
    this.codigoSolicitud = pedido.codigoSolicitud;
    this.nombreComprador = pedido.nombreComprador;
    this.telefonoComprador = pedido.telefonoComprador;
    this.total = Number(pedido.total);
    this.estado = pedido.estado;
    this.fechaPedido = pedido.fechaPedido;
    this.fechaActualizacion = pedido.fechaActualizacion;
  }
}

export class PedidoDetalleAdministrativoDto extends PedidoAdministrativoDto {
  @ApiProperty({ type: [DetallePedidoRespuestaDto] })
  detalles: DetallePedidoRespuestaDto[];

  @ApiProperty({
    type: [HistorialPedidoRespuestaDto],
    description: 'Cambios de estado en orden cronológico',
  })
  historial: HistorialPedidoRespuestaDto[];

  constructor(pedido: Pedido) {
    super(pedido);
    this.detalles = (pedido.detalles || []).map(
      (detalle) => new DetallePedidoRespuestaDto(detalle),
    );
    this.historial = [...(pedido.historial || [])]
      .sort(
        (a, b) =>
          new Date(a.fechaCambio).getTime() - new Date(b.fechaCambio).getTime(),
      )
      .map((cambio) => new HistorialPedidoRespuestaDto(cambio));
  }
}
