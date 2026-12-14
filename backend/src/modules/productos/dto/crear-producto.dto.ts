import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { normalizarCantidad } from './actualizar-existencias.dto';

const SoloSiSeEnvia = () => ValidateIf((_objeto, valor) => valor !== undefined);

const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const recortarRequerido = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : '';

export class CrearProductoDto {
  @ApiProperty({
    example: 'Teclado Mecánico RGB',
    description: 'Nombre del producto',
    maxLength: 150,
  })
  @Transform(recortarRequerido)
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(150, { message: 'El nombre no puede superar los 150 caracteres' })
  nombre: string;

  @ApiPropertyOptional({
    example: 'Teclado con switches red e iluminación RGB',
    description: 'Descripción del producto',
  })
  @Transform(recortar)
  @IsOptional()
  @IsString({ message: 'La descripción debe ser una cadena de texto' })
  descripcion?: string;

  @ApiProperty({
    example: 240000,
    description: 'Precio del producto en pesos colombianos (mayor que 0)',
  })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El precio debe ser un número con máximo 2 decimales' },
  )
  @IsPositive({ message: 'El precio debe ser mayor que 0' })
  precio: number;

  @ApiProperty({
    example: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3',
    description: 'URL de la imagen del producto',
    maxLength: 500,
  })
  @Transform(recortarRequerido)
  @IsString({ message: 'La URL de la imagen debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'La URL de la imagen es obligatoria' })
  @MaxLength(500, {
    message: 'La URL de la imagen no puede superar los 500 caracteres',
  })
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'La URL de la imagen no es válida' },
  )
  imagenUrl: string;

  @ApiPropertyOptional({
    example: 'EcomPacific',
    description: 'Marca del producto',
    maxLength: 100,
  })
  @Transform(recortar)
  @IsOptional()
  @IsString({ message: 'La marca debe ser una cadena de texto' })
  @MaxLength(100, { message: 'La marca no puede superar los 100 caracteres' })
  marca?: string;

  @ApiProperty({
    example: 1,
    description: 'Identificador de una categoría existente',
  })
  @Type(() => Number)
  @IsInt({ message: 'La categoría debe ser un número entero' })
  @Min(1, { message: 'La categoría es obligatoria' })
  idCategoria: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Indica si el producto queda visible en el catálogo',
    default: true,
  })
  @SoloSiSeEnvia()
  @IsBoolean({ message: 'El campo activo debe ser verdadero o falso' })
  activo?: boolean;

  @ApiProperty({
    example: 10,
    description: 'Cantidad de unidades disponibles en inventario (entero ≥ 0)',
  })
  @Transform(({ value }) => normalizarCantidad(value))
  @IsInt({ message: 'Las existencias deben ser un número entero' })
  @Max(2147483647)
  @Min(0, { message: 'Las existencias no pueden ser negativas' })
  cantidadDisponible: number;

  @ApiPropertyOptional({
    example: 5,
    description: 'Stock mínimo de inventario (entero ≥ 0)',
    default: 0,
  })
  @SoloSiSeEnvia()
  @Type(() => Number)
  @IsInt({ message: 'El stock mínimo debe ser un número entero' })
  @Min(0, { message: 'El stock mínimo no puede ser negativo' })
  stockMinimo?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Identificador del almacén donde se ubica el inventario',
    default: 1,
  })
  @SoloSiSeEnvia()
  @Type(() => Number)
  @IsInt({ message: 'El almacén debe ser un número entero' })
  @Min(1, { message: 'El almacén debe ser un identificador válido' })
  idAlmacen?: number;

  @ApiPropertyOptional({
    example: 'Almacén principal',
    description: 'Ubicación física del inventario',
    maxLength: 100,
  })
  @Transform(recortar)
  @IsOptional()
  @IsString({ message: 'La ubicación del almacén debe ser una cadena de texto' })
  @MaxLength(100, {
    message: 'La ubicación del almacén no puede superar los 100 caracteres',
  })
  ubicacionAlmacen?: string;
}
