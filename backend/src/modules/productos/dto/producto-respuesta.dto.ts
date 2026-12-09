import { ApiProperty } from '@nestjs/swagger';
import { Producto } from '../entities/producto.entity';

export class ProductoRespuestaDto {
  @ApiProperty({ example: 1, description: 'Identificador único del producto' })
  id: number;

  @ApiProperty({ example: 'Laptop Gaming Pro', description: 'Nombre del producto' })
  nombre: string;

  @ApiProperty({
    example: 'https://ejemplo.com/imagen.jpg',
    required: false,
    nullable: true,
    description: 'URL de la imagen del producto',
  })
  imagenUrl: string | null;

  @ApiProperty({ example: 2500000, description: 'Precio en COP' })
  precio: number;

  @ApiProperty({
    example: 15,
    description:
      'Unidades disponibles en inventario (suma de todos los almacenes)',
  })
  cantidadDisponible: number;

  @ApiProperty({
    example: 1,
    nullable: true,
    description: 'Identificador de la categoría del producto',
  })
  idCategoria: number | null;

  @ApiProperty({
    example: 'Tecnología',
    nullable: true,
    description: 'Nombre de la categoría del producto',
  })
  categoria: string | null;

  @ApiProperty({
    example: true,
    description: 'Indica si el producto está disponible para compra (activo y existencias mayores a 0)',
  })
  disponible: boolean;

  constructor(producto: Producto) {
    this.id = producto.id;
    this.nombre = producto.nombre;
    this.imagenUrl = producto.imagenUrl ?? null;
    this.precio = Number(producto.precio);
    this.idCategoria = producto.idCategoria ?? null;
    this.categoria = producto.categoria?.nombre ?? null;

    const existenciasTotales = (producto.inventarios || []).reduce(
      (total, inventario) => total + Number(inventario.cantidadDisponible || 0),
      0,
    );

    this.cantidadDisponible = existenciasTotales;
    this.disponible = Boolean(producto.activo) && existenciasTotales > 0;
  }

  static desdeEntidad(producto: Producto): ProductoRespuestaDto {
    return new ProductoRespuestaDto(producto);
  }

  static desdeArreglo(productos: Producto[]): ProductoRespuestaDto[] {
    return productos.map((producto) => new ProductoRespuestaDto(producto));
  }
}
