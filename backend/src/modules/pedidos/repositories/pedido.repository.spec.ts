import { Transaction } from 'sequelize';
import { Inventario } from '@modules/inventario/entities/inventario.entity';
import { InventarioRepository } from '@modules/inventario/repositories/inventario.repository';
import { InventarioService } from '@modules/inventario/services/inventario.service';
import { ProductoRepository } from '@modules/productos/repositories/producto.repository';
import { DetallePedido } from '../entities/detalle-pedido.entity';
import { EstadoPedido } from '../entities/estado-pedido.entity';
import { HistorialEstadoPedido } from '../entities/historial-estado-pedido.entity';
import { Pedido } from '../entities/pedido.entity';
import { TransicionEstadoPedido } from '../entities/transicion-estado-pedido.entity';
import { PedidoRepository } from './pedido.repository';

const CODIGO = '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70';

const transaccion = {} as Transaction;

const producto = {
  id: 1,
  nombre: 'Teclado Mecánico RGB',
  precio: 240000,
  activo: true,
};

function pedidoDePrueba(): Pedido {
  return {
    id: 7,
    codigoSolicitud: CODIGO,
    nombreComprador: 'Ana Pérez',
    telefonoComprador: '3001234567',
    total: 240000,
    fechaPedido: new Date('2026-12-09T15:00:00.000Z'),
    fechaActualizacion: new Date('2026-12-09T15:00:00.000Z'),
  } as unknown as Pedido;
}

function crearRepositorio() {
  const findOne = jest.fn();
  const transaction = jest.fn(async (retorno: (t: Transaction) => unknown) =>
    retorno(transaccion),
  );
  const crear = jest.fn();
  const bulkCreate = jest.fn();
  const crearHistorial = jest.fn();
  const buscarPorIdsConBloqueo = jest.fn().mockResolvedValue([producto]);
  const reservar = jest.fn().mockResolvedValue({
    estado: 'stock-insuficiente',
    idProducto: 1,
    cantidadDisponible: 0,
  });

  const modeloPedido = {
    findOne,
    create: crear,
    sequelize: { transaction },
  };

  const repositorio = new PedidoRepository(
    modeloPedido as unknown as typeof Pedido,
    { bulkCreate } as unknown as typeof DetallePedido,
    { create: crearHistorial } as unknown as typeof HistorialEstadoPedido,
    { findOne: jest.fn().mockResolvedValue({ id: 1, nombre: 'pendiente' }) } as unknown as typeof EstadoPedido,
    {} as typeof TransicionEstadoPedido,
    { buscarPorIdsConBloqueo } as unknown as ProductoRepository,
    { reservar } as unknown as InventarioService,
  );

  return {
    repositorio,
    findOne,
    transaction,
    crear,
    bulkCreate,
    crearHistorial,
  };
}

function crearRepositorioConInventarioReal() {
  const pedido = pedidoDePrueba();
  const inventarios = [
    { id: 1, idProducto: 1, cantidadDisponible: 1 } as Inventario,
  ];

  const findOne = jest.fn();
  const transaction = jest.fn(async (retorno: (t: Transaction) => unknown) =>
    retorno(transaccion),
  );
  const crear = jest.fn().mockResolvedValue({ id: pedido.id });
  const bulkCreate = jest.fn().mockResolvedValue(undefined);
  const crearHistorial = jest.fn().mockResolvedValue(undefined);
  const buscarPorIdsConBloqueo = jest.fn().mockResolvedValue([producto]);

  const buscarPorProductos = jest.fn(
    async (idsProductos: number[]) =>
      inventarios.filter((inventario) =>
        idsProductos.includes(inventario.idProducto),
      ) as Inventario[],
  );
  const actualizarCantidad = jest.fn(
    async (idInventario: number, cantidadDisponible: number) => {
      const inventario = inventarios.find(
        (registro) => registro.id === idInventario,
      );
      if (inventario) {
        inventario.cantidadDisponible = cantidadDisponible;
      }
    },
  );

  const servicioInventario = new InventarioService({
    buscarPorProductos,
    actualizarCantidad,
  } as unknown as InventarioRepository);

  const modeloPedido = {
    findOne,
    create: crear,
    sequelize: { transaction },
  };

  const repositorio = new PedidoRepository(
    modeloPedido as unknown as typeof Pedido,
    { bulkCreate } as unknown as typeof DetallePedido,
    { create: crearHistorial } as unknown as typeof HistorialEstadoPedido,
    { findOne: jest.fn().mockResolvedValue({ id: 1, nombre: 'pendiente' }) } as unknown as typeof EstadoPedido,
    {} as typeof TransicionEstadoPedido,
    { buscarPorIdsConBloqueo } as unknown as ProductoRepository,
    servicioInventario,
  );

  return {
    repositorio,
    pedido,
    inventarios,
    findOne,
    crear,
    bulkCreate,
    crearHistorial,
    actualizarCantidad,
  };
}

const datos = {
  codigoSolicitud: CODIGO,
  nombreComprador: 'Ana Pérez',
  telefonoComprador: '3001234567',
  items: [{ idProducto: 1, cantidad: 1 }],
};

describe('PedidoRepository.crearPedido', () => {
  it('devuelve el pedido de la solicitud concurrente cuando la reserva falla por stock', async () => {
    const pedido = pedidoDePrueba();
    const { repositorio, findOne, transaction, crear, bulkCreate } =
      crearRepositorio();

    findOne.mockResolvedValueOnce(null).mockResolvedValue(pedido);

    const resultado = await repositorio.crearPedido(datos);

    expect(resultado).toEqual({ estado: 'existente', pedido });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(crear).not.toHaveBeenCalled();
    expect(bulkCreate).not.toHaveBeenCalled();
  });

  it('mantiene el stock insuficiente cuando no existe una solicitud concurrente', async () => {
    const { repositorio, findOne } = crearRepositorio();

    findOne.mockResolvedValue(null);

    const resultado = await repositorio.crearPedido(datos);

    expect(resultado).toEqual({
      estado: 'stock-insuficiente',
      idProducto: 1,
      cantidadDisponible: 0,
    });
  });

  it('devuelve el pedido existente sin abrir una transacción', async () => {
    const pedido = pedidoDePrueba();
    const { repositorio, findOne, transaction } = crearRepositorio();

    findOne.mockResolvedValue(pedido);

    const resultado = await repositorio.crearPedido(datos);

    expect(resultado).toEqual({ estado: 'existente', pedido });
    expect(transaction).not.toHaveBeenCalled();
  });

  it('responde las dos solicitudes y descuenta una sola unidad', async () => {
    const {
      repositorio,
      pedido,
      inventarios,
      findOne,
      crear,
      bulkCreate,
      crearHistorial,
      actualizarCantidad,
    } = crearRepositorioConInventarioReal();

    findOne
      .mockResolvedValueOnce(null) // primera solicitud: aún no existe
      .mockResolvedValueOnce(pedido) // primera solicitud: recupera la creada
      .mockResolvedValueOnce(null) // segunda solicitud: revisó antes del commit
      .mockResolvedValue(pedido); // segunda solicitud: encuentra la ganadora

    const primera = await repositorio.crearPedido(datos);
    const segunda = await repositorio.crearPedido(datos);

    expect(primera).toEqual({ estado: 'creado', pedido });
    expect(segunda).toEqual({ estado: 'existente', pedido });
    expect(crear).toHaveBeenCalledTimes(1);
    expect(bulkCreate).toHaveBeenCalledTimes(1);
    expect(crearHistorial).toHaveBeenCalledTimes(1);
    expect(crearHistorial).toHaveBeenCalledWith(
      expect.objectContaining({ idEstadoAnterior: null, idEstadoNuevo: 1 }),
      { transaction: transaccion },
    );
    expect(actualizarCantidad).toHaveBeenCalledTimes(1);
    expect(actualizarCantidad).toHaveBeenCalledWith(1, 0, transaccion);
    expect(inventarios[0].cantidadDisponible).toBe(0);
  });
});
