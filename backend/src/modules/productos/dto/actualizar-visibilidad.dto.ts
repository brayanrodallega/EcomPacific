import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ActualizarVisibilidadDto {
  @ApiProperty({
    example: false,
    description:
      'Nuevo estado de publicación. true lo muestra en el catálogo y detalle público; false lo oculta sin borrarlo.',
  })
  @IsBoolean({ message: 'El campo activo debe ser verdadero o falso' })
  activo: boolean;
}
