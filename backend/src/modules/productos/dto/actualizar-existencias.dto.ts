import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

/**
 * Convierte a número únicamente cadenas que representan un valor numérico.
 * Las cadenas vacías, las que solo tienen espacios y los valores que no son
 * texto ni número (booleanos, objetos, arreglos, null) se dejan intactos para
 * que la validación los rechace en lugar de convertirlos a 0 o 1.
 */
function normalizarCantidad(valor: unknown): unknown {
  if (typeof valor !== 'string') {
    return valor;
  }

  const texto = valor.trim();
  if (texto === '' || !Number.isFinite(Number(texto))) {
    return valor;
  }

  return Number(texto);
}

export class ActualizarExistenciasDto {
  @ApiProperty({
    example: 15,
    description:
      'Nuevas unidades disponibles en inventario (entero mayor o igual que 0)',
  })
  @Transform(({ value }) => normalizarCantidad(value))
  @IsInt({ message: 'Las existencias deben ser un número entero' })
  @Min(0, { message: 'Las existencias no pueden ser negativas' })
  cantidadDisponible: number;
}
