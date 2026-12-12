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

function crearInventario(
  id: number,
  idProducto: number,
  cantidadDisponible: number,
): Inventario {
  return { id, idProducto, cantidadDisponible } as Inventario;
}

function crearRepositorio(inventarios: Inventario[]) {
  const transaccion = {
    LOCK: { UPDATE: 'UPDATE' },
  } as unknown as Transaction;

  const pedido = {
    id: 10,
    idEstadoPedido: 1,
    update: jest.fn().mockResolvedValue(undefined),
  };

  const pedidoActualizado = {
    id: 10,
    idEstadoPedido: 2,
  } as unknown as Pedido;

  const findByPk = jest
    .fn()
    .mockResolvedValueOnce(pedido)
    .mockResolvedValue(pedidoActualizado);

  const buscarPorProductos = jest.fn().mockResolvedValue(inventarios);
  const actualizarCantidad = jest.fn().mockResolvedValue(undefined);

  const servicioInventario = new InventarioService({
    buscarPorProductos,
    actualizarCantidad,
  } as unknown as InventarioRepository);

  const crearHistorial = jest.fn().mockResolvedValue(undefined);

  const modeloPedido = {
    sequelize: {
      transaction: jest.fn(
        async (retorno: (t: Transaction) => unknown) => retorno(transaccion),
      ),
    },
    findByPk,
  };

  const repositorio = new PedidoRepository(
    modeloPedido as unknown as typeof Pedido,
    {
      findAll: jest
        .fn()
        .mockResolvedValue([
          { idProducto: 1, cantidad: 2 },
          { idProducto: 2, cantidad: 1 },
        ]),
    } as unknown as typeof DetallePedido,
    { create: crearHistorial } as unknown as typeof HistorialEstadoPedido,
    {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 2, nombre: 'cancelado' } as EstadoPedido),
    } as unknown as typeof EstadoPedido,
    {
      count: jest.fn().mockResolvedValue(1),
    } as unknown as typeof TransicionEstadoPedido,
    {} as ProductoRepository,
    servicioInventario,
  );

  return {
    repositorio,
    transaccion,
    pedido,
    crearHistorial,
    actualizarCantidad,
  };
}

describe('PedidoRepository.cambiarEstado a cancelado', () => {
  it('no toca el stock, el pedido ni el historial si falta el inventario de un producto', async () => {
    const { repositorio, pedido, crearHistorial, actualizarCantidad } =
      crearRepositorio([crearInventario(1, 1, 10)]);

    const resultado = await repositorio.cambiarEstado(10, 'cancelado', 99);

    expect(resultado).toEqual({
      estado: 'inventario-no-disponible',
      idProducto: 2,
    });
    expect(actualizarCantidad).not.toHaveBeenCalled();
    expect(pedido.update).not.toHaveBeenCalled();
    expect(crearHistorial).not.toHaveBeenCalled();
  });

  it('restituye el stock de ambos productos y registra el cambio de estado', async () => {
    const { repositorio, transaccion, pedido, crearHistorial, actualizarCantidad } =
      crearRepositorio([
        crearInventario(1, 1, 10),
        crearInventario(2, 2, 4),
      ]);

    const resultado = await repositorio.cambiarEstado(10, 'cancelado', 99);

    expect(resultado.estado).toBe('actualizado');
    expect(actualizarCantidad).toHaveBeenNthCalledWith(1, 1, 12, transaccion);
    expect(actualizarCantidad).toHaveBeenNthCalledWith(2, 2, 5, transaccion);
    expect(pedido.update).toHaveBeenCalledTimes(1);
    expect(crearHistorial).toHaveBeenCalledTimes(1);
  });
});
