import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class ActualizarExistenciasDto {
  @ApiProperty({
    example: 15,
    description:
      'Nuevas unidades disponibles en inventario (entero mayor o igual que 0)',
  })
  @Type(() => Number)
  @IsInt({ message: 'Las existencias deben ser un número entero' })
  @Min(0, { message: 'Las existencias no pueden ser negativas' })
  cantidadDisponible: number;
}
