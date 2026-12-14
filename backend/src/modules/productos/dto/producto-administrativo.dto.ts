import { ApiProperty } from '@nestjs/swagger';
import { Producto } from '../entities/producto.entity';
import { ProductoDetalleRespuestaDto } from './producto-detalle-respuesta.dto';

export class ProductoAdministrativoDto extends ProductoDetalleRespuestaDto {
  @ApiProperty({
    example: true,
    description: 'Indica si el producto está activo o inactivo',
  })
  activo: boolean;

  @ApiProperty({
    example: 'EcomPacific',
    description: 'Marca del producto',
    nullable: true,
  })
  marca: string | null;

  @ApiProperty({
    example: 15,
    description: 'Cantidad de unidades disponibles en inventario',
  })
  cantidadDisponible: number;

  @ApiProperty({
    example: 5,
    description: 'Stock mínimo configurado',
  })
  stockMinimo: number;

  @ApiProperty({
    example: 1,
    description: 'Identificador del almacén',
    nullable: true,
  })
  idAlmacen: number | null;

  @ApiProperty({
    example: 'Almacén principal',
    description: 'Ubicación física del inventario',
    nullable: true,
  })
  ubicacionAlmacen: string | null;

  constructor(producto: Producto) {
    super(producto);

    const inventario = producto.inventarios?.reduce((primero, fila) =>
      fila.id < primero.id ? fila : primero, producto.inventarios[0]);

    this.activo = Boolean(producto.activo);
    this.marca = producto.marca ?? null;
    this.cantidadDisponible = inventario
      ? Number(inventario.cantidadDisponible)
      : 0;
    this.stockMinimo = inventario ? Number(inventario.stockMinimo) : 0;
    this.idAlmacen = inventario ? inventario.idAlmacen : null;
    this.ubicacionAlmacen = inventario?.ubicacionAlmacen ?? null;
  }

  static desdeEntidad(producto: Producto): ProductoAdministrativoDto {
    return new ProductoAdministrativoDto(producto);
  }
}
