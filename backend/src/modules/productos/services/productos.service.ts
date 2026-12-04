import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductoRepository } from '../repositories/producto.repository';
import { ProductoRespuestaDto } from '../dto/producto-respuesta.dto';
import { ProductoDetalleRespuestaDto } from '../dto/producto-detalle-respuesta.dto';
import { CrearProductoDto } from '../dto/crear-producto.dto';

@Injectable()
export class ProductosService {
  constructor(
    private readonly repositorioProducto: ProductoRepository,
  ) {}

  async obtenerTodos(): Promise<ProductoRespuestaDto[]> {
    const productos = await this.repositorioProducto.obtenerTodosActivos();
    return ProductoRespuestaDto.desdeArreglo(productos);
  }

  async buscarPorId(id: number): Promise<ProductoDetalleRespuestaDto> {
    const producto = await this.repositorioProducto.buscarPorId(id);
    if (!producto || !producto.activo) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }
    return ProductoDetalleRespuestaDto.desdeEntidad(producto);
  }

  async obtenerListadoAdministrativo() {
    const productos = await this.repositorioProducto.obtenerTodosParaAdministracion();
    return productos.map(({ id, nombre, precio, activo }) => ({
      id,
      nombre,
      precio: Number(precio),
      activo,
    }));
  }

  async obtenerCategorias() {
    const categorias = await this.repositorioProducto.obtenerCategorias();
    return categorias.map(({ id, nombre }) => ({ id, nombre }));
  }

  async crear(dto: CrearProductoDto): Promise<ProductoDetalleRespuestaDto> {
    const categoriaExiste = await this.repositorioProducto.categoriaExiste(
      dto.idCategoria,
    );

    if (!categoriaExiste) {
      throw new BadRequestException(
        `La categoría con ID ${dto.idCategoria} no existe`,
      );
    }

    const producto = await this.repositorioProducto.crearConInventario(
      {
        nombre: dto.nombre,
        descripcion: dto.descripcion || null,
        precio: dto.precio,
        imagenUrl: dto.imagenUrl,
        marca: dto.marca || null,
        idCategoria: dto.idCategoria,
        activo: dto.activo ?? true,
      },
      {
        idAlmacen: dto.idAlmacen ?? 1,
        ubicacionAlmacen: dto.ubicacionAlmacen || null,
        cantidadDisponible: dto.cantidadDisponible,
        stockMinimo: dto.stockMinimo ?? 0,
      },
    );

    return ProductoDetalleRespuestaDto.desdeEntidad(producto);
  }
}
