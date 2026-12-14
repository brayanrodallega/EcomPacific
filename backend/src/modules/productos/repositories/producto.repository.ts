import { ConflictException, Injectable, Inject } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Op, Transaction, WhereOptions, col, fn, where as condicionWhere } from 'sequelize';
import { Producto } from '../entities/producto.entity';
import { Inventario } from '@modules/inventario/entities/inventario.entity';
import { Categoria } from '@modules/categorias/entities/categoria.entity';

export interface FiltrosCatalogoProductos {
  buscar?: string;
  idCategoria?: number;
}

function escaparComodines(texto: string): string {
  return texto.replace(/[\\%_]/g, (caracter) => `\\${caracter}`);
}

export interface DatosNuevoProducto {
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string;
  marca: string | null;
  idCategoria: number;
  activo: boolean;
}

export interface DatosNuevoInventario {
  idAlmacen: number;
  ubicacionAlmacen: string | null;
  cantidadDisponible: number;
  stockMinimo: number;
}

export interface DatosActualizarProducto {
  nombre?: string;
  descripcion?: string | null;
  precio?: number;
  imagenUrl?: string;
  marca?: string | null;
  idCategoria?: number;
  activo?: boolean;
}

export interface DatosActualizarInventario {
  idAlmacen?: number;
  ubicacionAlmacen?: string | null;
  cantidadDisponible?: number;
  stockMinimo?: number;
}

export type ResultadoActualizarExistencias =
  | { estado: 'actualizado'; producto: Producto }
  | { estado: 'producto-no-encontrado' }
  | { estado: 'inventario-no-encontrado' }
  | { estado: 'existencias-desactualizadas' };

export const MENSAJE_EXISTENCIAS_DESACTUALIZADAS =
  'Las existencias cambiaron desde que abriste el producto. Recarga el detalle y revisa el ajuste antes de guardar.';

@Injectable()
export class ProductoRepository {
  constructor(
    @Inject(getModelToken(Producto))
    private readonly modeloProducto: typeof Producto,
    @Inject(getModelToken(Inventario))
    private readonly modeloInventario: typeof Inventario,
  ) {}

  async obtenerTodosActivos(
    filtros: FiltrosCatalogoProductos = {},
  ): Promise<Producto[]> {
    const condiciones: WhereOptions[] = [{ activo: true }];

    if (filtros.buscar) {
      const patron = `%${escaparComodines(filtros.buscar.toLowerCase())}%`;
      condiciones.push(
        condicionWhere(fn('LOWER', col('Producto.nombre')), {
          [Op.like]: patron,
        }) as unknown as WhereOptions,
      );
    }

    if (filtros.idCategoria) {
      condiciones.push({ idCategoria: filtros.idCategoria });
    }

    return this.modeloProducto.findAll({
      where: condiciones.length === 1 ? condiciones[0] : { [Op.and]: condiciones },
      include: [
        {
          model: Inventario,
        },
        {
          model: Categoria,
        },
      ],
      order: [['id', 'DESC']],
    });
  }

  async buscarPorId(id: number): Promise<Producto | null> {
    return this.modeloProducto.findByPk(id, {
      include: [
        {
          model: Inventario,
        },
        {
          model: Categoria,
        },
      ],
    });
  }

  async buscarPorIdsConBloqueo(
    ids: number[],
    transaccion: Transaction,
  ): Promise<Producto[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.modeloProducto.findAll({
      where: { id: { [Op.in]: ids } },
      order: [['id', 'ASC']],
      transaction: transaccion,
      lock: transaccion.LOCK.UPDATE,
    });
  }

  async obtenerTodosParaAdministracion(): Promise<Producto[]> {
    return this.modeloProducto.findAll({
      attributes: ['id', 'nombre', 'precio', 'activo'],
      order: [['id', 'DESC']],
    });
  }

  async crearConInventario(
    datosProducto: DatosNuevoProducto,
    datosInventario: DatosNuevoInventario,
  ): Promise<Producto> {
    const conexion = this.modeloProducto.sequelize;

    if (!conexion) {
      throw new Error('No hay conexión con la base de datos');
    }

    return conexion.transaction(async (transaccion) => {
      const producto = await this.modeloProducto.create(
        datosProducto as never,
        { transaction: transaccion },
      );

      await this.modeloInventario.create(
        { ...datosInventario, idProducto: producto.id } as never,
        { transaction: transaccion },
      );

      const creado = await this.modeloProducto.findByPk(producto.id, {
        include: [{ model: Inventario }, { model: Categoria }],
        transaction: transaccion,
      });

      if (!creado) {
        throw new Error('No se pudo recuperar el producto creado');
      }

      return creado;
    });
  }

  async actualizarVisibilidad(
    id: number,
    activo: boolean,
  ): Promise<Producto | null> {
    const conexion = this.modeloProducto.sequelize;

    if (!conexion) {
      throw new Error('No hay conexión con la base de datos');
    }

    return conexion.transaction(async (transaccion) => {
      const producto = await this.modeloProducto.findByPk(id, {
        transaction: transaccion,
        lock: transaccion.LOCK.UPDATE,
      });

      if (!producto) {
        return null;
      }

      await producto.update({ activo } as never, {
        transaction: transaccion,
      });

      return this.modeloProducto.findByPk(id, {
        include: [{ model: Inventario }, { model: Categoria }],
        transaction: transaccion,
      });
    });
  }

  async actualizarExistencias(
    id: number,
    cantidadDisponible: number,
    cantidadDisponibleEsperada: number,
  ): Promise<ResultadoActualizarExistencias> {
    const conexion = this.modeloProducto.sequelize;

    if (!conexion) {
      throw new Error('No hay conexión con la base de datos');
    }

    return conexion.transaction(async (transaccion) => {
      const producto = await this.modeloProducto.findByPk(id, {
        transaction: transaccion,
        lock: transaccion.LOCK.UPDATE,
      });

      if (!producto) {
        return { estado: 'producto-no-encontrado' };
      }

      const inventario = await this.modeloInventario.findOne({
        where: { idProducto: id },
        order: [['id', 'ASC']],
        transaction: transaccion,
        lock: transaccion.LOCK.UPDATE,
      });

      if (!inventario) {
        return { estado: 'inventario-no-encontrado' };
      }

      if (Number(inventario.cantidadDisponible) !== cantidadDisponibleEsperada) {
        return { estado: 'existencias-desactualizadas' };
      }

      await inventario.update({ cantidadDisponible } as never, {
        transaction: transaccion,
      });

      const actualizado = await this.modeloProducto.findByPk(id, {
        include: [{ model: Inventario }, { model: Categoria }],
        transaction: transaccion,
      });

      if (!actualizado) {
        return { estado: 'producto-no-encontrado' };
      }

      return { estado: 'actualizado', producto: actualizado };
    });
  }

  async actualizarConInventario(
    id: number,
    datosProducto: DatosActualizarProducto,
    datosInventario: DatosActualizarInventario,
    cantidadDisponibleEsperada?: number,
  ): Promise<Producto | null> {
    const conexion = this.modeloProducto.sequelize;

    if (!conexion) {
      throw new Error('No hay conexión con la base de datos');
    }

    return conexion.transaction(async (transaccion) => {
      const producto = await this.modeloProducto.findByPk(id, {
        transaction: transaccion,
        lock: transaccion.LOCK.UPDATE,
      });

      if (!producto) {
        return null;
      }

      if (Object.keys(datosProducto).length > 0) {
        await producto.update(datosProducto as never, {
          transaction: transaccion,
        });
      }

      if (Object.keys(datosInventario).length > 0) {
        const inventario = await this.modeloInventario.findOne({
          where: { idProducto: id },
          order: [['id', 'ASC']],
          transaction: transaccion,
          lock: transaccion.LOCK.UPDATE,
        });

        // La excepción revierte también cualquier cambio comercial de este PATCH.
        if (
          datosInventario.cantidadDisponible !== undefined &&
          Number(inventario?.cantidadDisponible ?? 0) !== cantidadDisponibleEsperada
        ) {
          throw new ConflictException(MENSAJE_EXISTENCIAS_DESACTUALIZADAS);
        }

        if (inventario) {
          await inventario.update(datosInventario as never, {
            transaction: transaccion,
          });
        } else {
          await this.modeloInventario.create(
            {
              idProducto: id,
              idAlmacen: datosInventario.idAlmacen ?? 1,
              ubicacionAlmacen: datosInventario.ubicacionAlmacen ?? null,
              cantidadDisponible: datosInventario.cantidadDisponible ?? 0,
              stockMinimo: datosInventario.stockMinimo ?? 0,
            } as never,
            { transaction: transaccion },
          );
        }
      }

      return this.modeloProducto.findByPk(id, {
        include: [{ model: Inventario }, { model: Categoria }],
        transaction: transaccion,
      });
    });
  }
}
