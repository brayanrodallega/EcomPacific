import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Min } from 'class-validator';
import { normalizarEntero } from '@utils/normalizar-entero';

export class ItemPedidoDto {
  @ApiProperty({
    example: 1,
    description: 'Identificador del producto que se quiere pedir',
  })
  @Transform(({ value }) => normalizarEntero(value))
  @IsInt({ message: 'El producto debe tener un identificador entero' })
  @Min(1, { message: 'El producto debe tener un identificador válido' })
  idProducto: number;

  @ApiProperty({
    example: 2,
    description: 'Unidades que se quieren pedir (entero mayor o igual que 1)',
  })
  @Transform(({ value }) => normalizarEntero(value))
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor o igual que 1' })
  cantidad: number;
}
