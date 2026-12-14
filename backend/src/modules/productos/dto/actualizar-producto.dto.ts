import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min, ValidateIf } from 'class-validator';
import { normalizarCantidad } from './actualizar-existencias.dto';
import { CrearProductoDto } from './crear-producto.dto';

export class ActualizarProductoDto extends PartialType(CrearProductoDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({ example: 10, description: 'Obligatoria al modificar cantidadDisponible; valor leído del detalle administrativo' })
  @ValidateIf((dto, value) => dto.cantidadDisponible !== undefined || value !== undefined)
  @Transform(({ value }) => normalizarCantidad(value))
  @IsInt({ message: 'Informa las existencias originales como número entero' })
  @Min(0)
  @Max(2147483647)
  cantidadDisponibleEsperada?: number;
}
