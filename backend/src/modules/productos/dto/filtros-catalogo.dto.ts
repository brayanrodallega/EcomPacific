import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

function normalizarTexto(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const texto = value.trim();
  return texto === '' ? undefined : texto;
}

function normalizarCategoria(value: unknown): unknown {
  if (value === '' || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const texto = value.trim();
  if (texto === '' || !Number.isFinite(Number(texto))) {
    return value;
  }

  return Number(texto);
}

export class FiltrosCatalogoDto {
  @ApiPropertyOptional({
    example: 'teclado',
    description:
      'Texto a buscar en el nombre del producto, sin distinguir mayúsculas. Vacío se ignora.',
    maxLength: 150,
  })
  @IsOptional()
  @Transform(({ value }) => normalizarTexto(value))
  @IsString({ message: 'El texto de búsqueda debe ser una cadena' })
  @MaxLength(150, {
    message: 'El texto de búsqueda no puede superar los 150 caracteres',
  })
  buscar?: string;

  @ApiPropertyOptional({
    example: 1,
    description:
      'Identificador de la categoría. Vacío se ignora. Se puede combinar con buscar.',
  })
  @IsOptional()
  @Transform(({ value }) => normalizarCategoria(value))
  @IsInt({ message: 'La categoría debe tener un identificador entero' })
  @Min(1, { message: 'La categoría debe tener un identificador válido' })
  idCategoria?: number;
}
