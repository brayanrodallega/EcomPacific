import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ItemPedidoDto } from './item-pedido.dto';

const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : '';

export class CrearPedidoDto {
  @ApiProperty({
    example: 'Ana Pérez',
    description: 'Nombre de quien recoge el pedido',
    maxLength: 150,
  })
  @Transform(recortar)
  @IsString({ message: 'El nombre del comprador debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre del comprador es obligatorio' })
  @MaxLength(150, {
    message: 'El nombre del comprador no puede superar los 150 caracteres',
  })
  nombreComprador: string;

  @ApiProperty({
    example: '3001234567',
    description: 'Teléfono de contacto para coordinar la recogida',
    maxLength: 30,
  })
  @Transform(recortar)
  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+\-()\s.]{7,30}$/, {
    message: 'El teléfono no tiene un formato válido',
  })
  telefonoComprador: string;

  @ApiProperty({
    type: [ItemPedidoDto],
    description: 'Productos y cantidades del pedido',
  })
  @IsArray({ message: 'Los productos del pedido deben ser una lista' })
  @ArrayMinSize(1, { message: 'El pedido debe tener al menos un producto' })
  @ArrayMaxSize(50, { message: 'El pedido no puede superar los 50 productos' })
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items: ItemPedidoDto[];

  @ApiPropertyOptional({
    example: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70',
    description:
      'Identificador único de la solicitud para que un reintento no cree un segundo pedido. Si no se envía, el servidor genera uno.',
  })
  @IsOptional()
  @IsUUID('all', { message: 'El código de solicitud debe ser un UUID válido' })
  codigoSolicitud?: string;
}
