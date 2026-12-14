import { Injectable, Inject } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Includeable, Transaction, UniqueConstraintError } from 'sequelize';
import { Producto } from '@modules/productos/entities/producto.entity';
import { ProductoRepository } from '@modules/productos/repositories/producto.repository';
import { InventarioService } from '@modules/inventario/services/inventario.service';
import { Pedido } from '../entities/pedido.entity';
import { DetallePedido } from '../entities/detalle-pedido.entity';
import { HistorialEstadoPedido } from '../entities/historial-estado-pedido.entity';
import { EstadoPedido } from '../entities/estado-pedido.entity';
import { TransicionEstadoPedido } from '../entities/transicion-estado-pedido.entity';

const ESTADO_INICIAL = 'pendiente';
const ESTADO_CANCELADO = 'cancelado';

const INCLUIR_ESTADO: Includeable = { model: EstadoPedido, as: 'estado' };

const INCLUIR_ESTADO_CON_TRANSICIONES: Includeable = {
  model: EstadoPedido,
  as: 'estado',
  include: [
    {
      model: TransicionEstadoPedido,
      as: 'transicionesSalientes',
      include: [{ model: EstadoPedido, as: 'estadoDestino' }],
    },
  ],
};

const INCLUIR_DETALLE_COMPLETO: Includeable[] = [
  INCLUIR_ESTADO_CON_TRANSICIONES,
  { model: DetallePedido },
  {
    model: HistorialEstadoPedido,
    include: [
      { model: EstadoPedido, as: 'estadoAnterior' },
      { model: EstadoPedido, as: 'estadoNuevo' },
    ],
  },
];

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

export type ResultadoCambiarEstado =
  | { estado: 'actualizado'; pedido: Pedido }
  | { estado: 'no-encontrado' }
  | { estado: 'estado-no-encontrado'; estadoSolicitado: string }
  | {
      estado: 'transicion-invalida';
      estadoActual: string;
      estadoSolicitado: string;
    }
  | { estado: 'inventario-no-disponible'; idProducto: number };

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
    @Inject(getModelToken(EstadoPedido))
    private readonly modeloEstado: typeof EstadoPedido,
    @Inject(getModelToken(TransicionEstadoPedido))
    private readonly modeloTransicion: typeof TransicionEstadoPedido,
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

        const estadoInicial = await this.obtenerEstadoPorNombre(
          ESTADO_INICIAL,
          transaccion,
        );

        if (!estadoInicial) {
          throw new Error(
            `No existe el estado de pedido '${ESTADO_INICIAL}'. Ejecute las migraciones.`,
          );
        }

        const ahora = new Date();
        const pedido = await this.modeloPedido.create(
          {
            codigoSolicitud: datos.codigoSolicitud,
            nombreComprador: datos.nombreComprador,
            telefonoComprador: datos.telefonoComprador,
            total,
            idEstadoPedido: estadoInicial.id,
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
            idEstadoAnterior: null,
            idEstadoNuevo: estadoInicial.id,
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
      include: [INCLUIR_ESTADO],
      order: [
        ['fechaPedido', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  async buscarDetallePorId(id: number): Promise<Pedido | null> {
    return this.modeloPedido.findByPk(id, {
      include: INCLUIR_DETALLE_COMPLETO,
    });
  }

  async cambiarEstado(
    id: number,
    nombreEstadoSolicitado: string,
    idUsuario: number,
  ): Promise<ResultadoCambiarEstado> {
    const conexion = this.modeloPedido.sequelize;

    if (!conexion) {
      throw new Error('No hay conexión con la base de datos');
    }

    return conexion.transaction(async (transaccion) => {
      const pedido = await this.modeloPedido.findByPk(id, {
        transaction: transaccion,
        lock: transaccion.LOCK.UPDATE,
      });

      if (!pedido) {
        return { estado: 'no-encontrado' } as const;
      }

      const estadoDestino = await this.obtenerEstadoPorNombre(
        nombreEstadoSolicitado,
        transaccion,
      );

      if (!estadoDestino) {
        return {
          estado: 'estado-no-encontrado',
          estadoSolicitado: nombreEstadoSolicitado,
        } as const;
      }

      const transicionPermitida = await this.modeloTransicion.count({
        where: {
          idEstadoOrigen: pedido.idEstadoPedido,
          idEstadoDestino: estadoDestino.id,
        },
        transaction: transaccion,
      });

      if (transicionPermitida === 0) {
        const estadoActual = await this.modeloEstado.findByPk(
          pedido.idEstadoPedido,
          { transaction: transaccion },
        );

        return {
          estado: 'transicion-invalida',
          estadoActual: estadoActual?.nombre ?? String(pedido.idEstadoPedido),
          estadoSolicitado: estadoDestino.nombre,
        } as const;
      }

      if (estadoDestino.nombre === ESTADO_CANCELADO) {
        const detalles = await this.modeloDetalle.findAll({
          where: { idPedido: id },
          transaction: transaccion,
        });

        const restitucion = await this.servicioInventario.restituir(
          detalles.map((detalle) => ({
            idProducto: detalle.idProducto,
            cantidad: detalle.cantidad,
          })),
          transaccion,
        );

        if (restitucion.estado === 'inventario-no-disponible') {
          return {
            estado: 'inventario-no-disponible',
            idProducto: restitucion.idProducto,
          } as const;
        }
      }

      const idEstadoAnterior = pedido.idEstadoPedido;
      const ahora = new Date();

      await pedido.update(
        { idEstadoPedido: estadoDestino.id, fechaActualizacion: ahora } as never,
        { transaction: transaccion },
      );

      await this.modeloHistorial.create(
        {
          idPedido: pedido.id,
          idEstadoAnterior,
          idEstadoNuevo: estadoDestino.id,
          idUsuario,
          fechaCambio: ahora,
        } as never,
        { transaction: transaccion },
      );

      const actualizado = await this.modeloPedido.findByPk(id, {
        include: INCLUIR_DETALLE_COMPLETO,
        transaction: transaccion,
      });

      if (!actualizado) {
        throw new Error('No se pudo recuperar el pedido actualizado');
      }

      return { estado: 'actualizado', pedido: actualizado } as const;
    });
  }

  private async buscarPorCodigoSolicitud(
    codigoSolicitud: string,
    transaccion?: Transaction,
  ): Promise<Pedido | null> {
    return this.modeloPedido.findOne({
      where: { codigoSolicitud },
      include: [INCLUIR_ESTADO, { model: DetallePedido }],
      transaction: transaccion,
    });
  }

  private async obtenerEstadoPorNombre(
    nombre: string,
    transaccion?: Transaction,
  ): Promise<EstadoPedido | null> {
    return this.modeloEstado.findOne({
      where: { nombre },
      transaction: transaccion,
    });
  }
}
