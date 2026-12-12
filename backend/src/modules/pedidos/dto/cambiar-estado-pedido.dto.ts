import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CambiarEstadoPedidoDto {
  @ApiProperty({
    example: 'confirmado',
    description:
      'Nombre del nuevo estado, tal como está registrado en la tabla estado_pedido. Solo se permiten las transiciones registradas en transicion_estado_pedido.',
    maxLength: 50,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'El estado debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El estado es obligatorio' })
  @MaxLength(50, { message: 'El estado no puede superar los 50 caracteres' })
  estado: string;
}
