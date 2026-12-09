import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export const ESTADOS_DESTINO: EstadoPedido[] = [
  EstadoPedido.CONFIRMADO,
  EstadoPedido.ENTREGADO,
  EstadoPedido.CANCELADO,
];

export class CambiarEstadoPedidoDto {
  @ApiProperty({
    enum: ESTADOS_DESTINO,
    example: EstadoPedido.CONFIRMADO,
    description:
      'Nuevo estado del pedido. Solo se permiten las transiciones válidas.',
  })
  @IsIn(ESTADOS_DESTINO, {
    message: 'El estado debe ser confirmado, entregado o cancelado',
  })
  estado: EstadoPedido;
}
