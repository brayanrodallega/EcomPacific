import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DatosActualizarInventario,
  DatosActualizarProducto,
  FiltrosCatalogoProductos,
  MENSAJE_EXISTENCIAS_DESACTUALIZADAS,
  ProductoRepository,
} from '../repositories/producto.repository';
import { ProductoRespuestaDto } from '../dto/producto-respuesta.dto';
import { FiltrosCatalogoDto } from '../dto/filtros-catalogo.dto';
import { ProductoDetalleRespuestaDto } from '../dto/producto-detalle-respuesta.dto';
import { ProductoAdministrativoDto } from '../dto/producto-administrativo.dto';
import { CrearProductoDto } from '../dto/crear-producto.dto';
import { ActualizarProductoDto } from '../dto/actualizar-producto.dto';
import { ActualizarVisibilidadDto } from '../dto/actualizar-visibilidad.dto';
import { ActualizarExistenciasDto } from '../dto/actualizar-existencias.dto';
import { CategoriasService } from '@modules/categorias/services/categorias.service';

@Injectable()
export class ProductosService {
  constructor(
    private readonly repositorioProducto: ProductoRepository,
    private readonly servicioCategorias: CategoriasService,
  ) {}

  async obtenerTodos(
    filtros: FiltrosCatalogoDto = {},
  ): Promise<ProductoRespuestaDto[]> {
    const filtrosLimpios: FiltrosCatalogoProductos = {
      buscar: filtros.buscar,
      idCategoria: filtros.idCategoria,
    };

    const productos =
      await this.repositorioProducto.obtenerTodosActivos(filtrosLimpios);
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

  async buscarDetalleAdministrativo(
    id: number,
  ): Promise<ProductoAdministrativoDto> {
    const producto = await this.repositorioProducto.buscarPorId(id);

    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    return ProductoAdministrativoDto.desdeEntidad(producto);
  }

  async crear(dto: CrearProductoDto): Promise<ProductoDetalleRespuestaDto> {
    const categoriaExiste = await this.servicioCategorias.existe(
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

  async actualizar(
    id: number,
    dto: ActualizarProductoDto,
  ): Promise<ProductoAdministrativoDto> {
    if (dto.idCategoria !== undefined) {
      const categoriaExiste = await this.servicioCategorias.existe(
        dto.idCategoria,
      );

      if (!categoriaExiste) {
        throw new BadRequestException(
          `La categoría con ID ${dto.idCategoria} no existe`,
        );
      }
    }

    const producto = await this.repositorioProducto.actualizarConInventario(
      id,
      this.construirDatosProducto(dto),
      this.construirDatosInventario(dto),
      dto.cantidadDisponibleEsperada,
    );

    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    return ProductoAdministrativoDto.desdeEntidad(producto);
  }

  async cambiarVisibilidad(
    id: number,
    dto: ActualizarVisibilidadDto,
  ): Promise<ProductoAdministrativoDto> {
    const producto = await this.repositorioProducto.actualizarVisibilidad(
      id,
      dto.activo,
    );

    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    return ProductoAdministrativoDto.desdeEntidad(producto);
  }

  async ajustarExistencias(
    id: number,
    dto: ActualizarExistenciasDto,
  ): Promise<ProductoAdministrativoDto> {
    const resultado =
      await this.repositorioProducto.actualizarExistencias(
        id,
        dto.cantidadDisponible,
        dto.cantidadDisponibleEsperada,
      );

    if (resultado.estado === 'producto-no-encontrado') {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    if (resultado.estado === 'existencias-desactualizadas') {
      throw new ConflictException(MENSAJE_EXISTENCIAS_DESACTUALIZADAS);
    }

    if (resultado.estado === 'inventario-no-encontrado') {
      throw new ConflictException(
        `El producto con ID ${id} no tiene un registro de inventario asociado`,
      );
    }

    return ProductoAdministrativoDto.desdeEntidad(resultado.producto);
  }

  private construirDatosProducto(
    dto: ActualizarProductoDto,
  ): DatosActualizarProducto {
    const datos: DatosActualizarProducto = {};

    if (dto.nombre !== undefined) {
      datos.nombre = dto.nombre;
    }
    if (dto.descripcion !== undefined) {
      datos.descripcion = dto.descripcion || null;
    }
    if (dto.precio !== undefined) {
      datos.precio = dto.precio;
    }
    if (dto.imagenUrl !== undefined) {
      datos.imagenUrl = dto.imagenUrl;
    }
    if (dto.marca !== undefined) {
      datos.marca = dto.marca || null;
    }
    if (dto.idCategoria !== undefined) {
      datos.idCategoria = dto.idCategoria;
    }
    if (dto.activo !== undefined) {
      datos.activo = dto.activo;
    }

    return datos;
  }

  private construirDatosInventario(
    dto: ActualizarProductoDto,
  ): DatosActualizarInventario {
    const datos: DatosActualizarInventario = {};

    if (dto.idAlmacen !== undefined) {
      datos.idAlmacen = dto.idAlmacen;
    }
    if (dto.ubicacionAlmacen !== undefined) {
      datos.ubicacionAlmacen = dto.ubicacionAlmacen || null;
    }
    if (dto.cantidadDisponible !== undefined) {
      datos.cantidadDisponible = dto.cantidadDisponible;
    }
    if (dto.stockMinimo !== undefined) {
      datos.stockMinimo = dto.stockMinimo;
    }

    return datos;
  }
}
