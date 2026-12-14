import { Injectable, Inject } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Transaction, UniqueConstraintError } from 'sequelize';
import { Producto } from '@modules/productos/entities/producto.entity';
import { ProductoRepository } from '@modules/productos/repositories/producto.repository';
import { InventarioService } from '@modules/inventario/services/inventario.service';
import { Pedido } from '../entities/pedido.entity';
import { DetallePedido } from '../entities/detalle-pedido.entity';
import { HistorialEstadoPedido } from '../entities/historial-estado-pedido.entity';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export interface ItemPedidoSolicitado {
  idProducto: number;
  cantidad: number;
}

export interface DatosCrearPedido {
  codigoSolicitud: string;
  nombreComprador: string;
  telefonoComprador: string;
  items: ItemPedidoSolicitado[];
}

export type ResultadoCrearPedido =
  | { estado: 'creado'; pedido: Pedido }
  | { estado: 'existente'; pedido: Pedido }
  | { estado: 'producto-no-encontrado'; idProducto: number }
  | { estado: 'producto-inactivo'; idProducto: number }
  | {
      estado: 'stock-insuficiente';
      idProducto: number;
      cantidadDisponible: number;
    };

interface LineaPedido {
  idProducto: number;
  nombreProducto: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
}

function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class PedidoRepository {
  constructor(
    @Inject(getModelToken(Pedido))
    private readonly modeloPedido: typeof Pedido,
    @Inject(getModelToken(DetallePedido))
    private readonly modeloDetalle: typeof DetallePedido,
    @Inject(getModelToken(HistorialEstadoPedido))
    private readonly modeloHistorial: typeof HistorialEstadoPedido,
    private readonly repositorioProducto: ProductoRepository,
    private readonly servicioInventario: InventarioService,
  ) {}

  async crearPedido(datos: DatosCrearPedido): Promise<ResultadoCrearPedido> {
    const conexion = this.modeloPedido.sequelize;

    if (!conexion) {
      throw new Error('No hay conexión con la base de datos');
    }

    const existente = await this.buscarPorCodigoSolicitud(
      datos.codigoSolicitud,
    );
    if (existente) {
      return { estado: 'existente', pedido: existente };
    }

    try {
      const resultado = await conexion.transaction(async (transaccion) => {
        const idsProductos = [
          ...new Set(datos.items.map((item) => item.idProducto)),
        ].sort((a, b) => a - b);

        const productos =
          await this.repositorioProducto.buscarPorIdsConBloqueo(
            idsProductos,
            transaccion,
          );

        const productosPorId = new Map(
          productos.map((producto) => [producto.id, producto]),
        );

        for (const item of datos.items) {
          const producto = productosPorId.get(item.idProducto);

          if (!producto) {
            return {
              estado: 'producto-no-encontrado',
              idProducto: item.idProducto,
            } as const;
          }

          if (!producto.activo) {
            return {
              estado: 'producto-inactivo',
              idProducto: item.idProducto,
            } as const;
          }
        }

        const lineas: LineaPedido[] = datos.items.map((item) => {
          const producto = productosPorId.get(item.idProducto) as Producto;
          const precioUnitario = Number(producto.precio);
          return {
            idProducto: item.idProducto,
            nombreProducto: producto.nombre,
            precioUnitario,
            cantidad: item.cantidad,
            subtotal: redondear2(precioUnitario * item.cantidad),
          };
        });

        const total = redondear2(
          lineas.reduce((acumulado, linea) => acumulado + linea.subtotal, 0),
        );

        const reserva = await this.servicioInventario.reservar(
          datos.items,
          transaccion,
        );

        if (reserva.estado === 'stock-insuficiente') {
          return {
            estado: 'stock-insuficiente',
            idProducto: reserva.idProducto,
            cantidadDisponible: reserva.cantidadDisponible,
          } as const;
        }

        const ahora = new Date();
        const pedido = await this.modeloPedido.create(
          {
            codigoSolicitud: datos.codigoSolicitud,
            nombreComprador: datos.nombreComprador,
            telefonoComprador: datos.telefonoComprador,
            total,
            estado: EstadoPedido.PENDIENTE,
            fechaPedido: ahora,
            fechaActualizacion: ahora,
          } as never,
          { transaction: transaccion },
        );

        await this.modeloDetalle.bulkCreate(
          lineas.map((linea) => ({
            ...linea,
            idPedido: pedido.id,
          })) as never,
          { transaction: transaccion },
        );

        await this.modeloHistorial.create(
          {
            idPedido: pedido.id,
            estadoAnterior: null,
            estadoNuevo: EstadoPedido.PENDIENTE,
            idUsuario: null,
            fechaCambio: ahora,
          } as never,
          { transaction: transaccion },
        );

        const creado = await this.buscarPorCodigoSolicitud(
          datos.codigoSolicitud,
          transaccion,
        );

        if (!creado) {
          throw new Error('No se pudo recuperar el pedido creado');
        }

        return { estado: 'creado', pedido: creado } as const;
      });

      if (resultado.estado === 'creado') {
        return resultado;
      }

      // Si otra solicitud con el mismo codigo gano la carrera, la reserva de
      // stock pudo fallar antes de llegar a la insercion. Se vuelve a consultar
      // fuera de la transaccion para devolver el pedido ya creado.
      const concurrente = await this.buscarPorCodigoSolicitud(
        datos.codigoSolicitud,
      );
      if (concurrente) {
        return { estado: 'existente', pedido: concurrente };
      }

      return resultado;
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        const existenteTrasConflicto = await this.buscarPorCodigoSolicitud(
          datos.codigoSolicitud,
        );
        if (existenteTrasConflicto) {
          return { estado: 'existente', pedido: existenteTrasConflicto };
        }
      }
      throw error;
    }
  }

  async listarTodos(): Promise<Pedido[]> {
    return this.modeloPedido.findAll({
      order: [
        ['fechaPedido', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  async buscarDetallePorId(id: number): Promise<Pedido | null> {
    return this.modeloPedido.findByPk(id, {
      include: [{ model: DetallePedido }, { model: HistorialEstadoPedido }],
    });
  }

  private async buscarPorCodigoSolicitud(
    codigoSolicitud: string,
    transaccion?: Transaction,
  ): Promise<Pedido | null> {
    return this.modeloPedido.findOne({
      where: { codigoSolicitud },
      include: [{ model: DetallePedido }],
      transaction: transaccion,
    });
  }
}
