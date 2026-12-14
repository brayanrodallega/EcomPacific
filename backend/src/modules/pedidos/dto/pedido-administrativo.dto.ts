import { ApiProperty } from '@nestjs/swagger';
import { DetallePedidoRespuestaDto } from './pedido-creado-respuesta.dto';
import { Pedido } from '../entities/pedido.entity';
import { HistorialEstadoPedido } from '../entities/historial-estado-pedido.entity';

export class HistorialPedidoRespuestaDto {
  @ApiProperty({
    example: 'pendiente',
    description: 'Estado anterior; null cuando se creó el pedido',
    nullable: true,
  })
  estadoAnterior: string | null;

  @ApiProperty({ example: 'confirmado' })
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
    this.estadoAnterior = historial.estadoAnterior?.nombre ?? null;
    this.estadoNuevo = historial.estadoNuevo?.nombre ?? '';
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

  @ApiProperty({ example: 'pendiente', description: 'Nombre del estado actual' })
  estado: string;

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
    this.estado = pedido.estado?.nombre ?? '';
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

  @ApiProperty({
    type: [String],
    example: ['confirmado', 'cancelado'],
    description:
      'Estados a los que puede pasar el pedido desde su estado actual; vacío si el estado es final',
  })
  transicionesDisponibles: string[];

  constructor(pedido: Pedido) {
    super(pedido);
    this.transicionesDisponibles = [
      ...(pedido.estado?.transicionesSalientes || []),
    ]
      .filter((transicion) => transicion.estadoDestino)
      .sort((a, b) => a.idEstadoDestino - b.idEstadoDestino)
      .map((transicion) => transicion.estadoDestino!.nombre);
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
