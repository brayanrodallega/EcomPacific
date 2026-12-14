import { Transaction } from 'sequelize';
import { Inventario } from '../entities/inventario.entity';
import { InventarioRepository } from '../repositories/inventario.repository';
import { InventarioService } from './inventario.service';

const transaccion = {} as Transaction;

function crearInventario(
  id: number,
  idProducto: number,
  cantidadDisponible: number,
): Inventario {
  return { id, idProducto, cantidadDisponible } as Inventario;
}

function crearServicio(inventarios: Inventario[]) {
  const buscarPorProductos = jest.fn().mockResolvedValue(inventarios);
  const actualizarCantidad = jest.fn().mockResolvedValue(undefined);
  const repositorio = {
    buscarPorProductos,
    actualizarCantidad,
  } as unknown as InventarioRepository;

  return {
    servicio: new InventarioService(repositorio),
    buscarPorProductos,
    actualizarCantidad,
  };
}

describe('InventarioService.reservar', () => {
  it('descuenta de un solo almacén', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 15),
    ]);

    const resultado = await servicio.reservar(
      [{ idProducto: 1, cantidad: 4 }],
      transaccion,
    );

    expect(resultado).toEqual({ estado: 'reservado' });
    expect(actualizarCantidad).toHaveBeenCalledWith(1, 11, transaccion);
  });

  it('reparte el descuento entre varios almacenes en orden', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 3),
      crearInventario(2, 1, 5),
    ]);

    const resultado = await servicio.reservar(
      [{ idProducto: 1, cantidad: 6 }],
      transaccion,
    );

    expect(resultado).toEqual({ estado: 'reservado' });
    expect(actualizarCantidad).toHaveBeenNthCalledWith(1, 1, 0, transaccion);
    expect(actualizarCantidad).toHaveBeenNthCalledWith(2, 2, 2, transaccion);
  });

  it('rechaza la reserva sin descontar cuando falta stock', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 2),
    ]);

    const resultado = await servicio.reservar(
      [{ idProducto: 1, cantidad: 3 }],
      transaccion,
    );

    expect(resultado).toEqual({
      estado: 'stock-insuficiente',
      idProducto: 1,
      cantidadDisponible: 2,
    });
    expect(actualizarCantidad).not.toHaveBeenCalled();
  });

  it('suma las líneas del mismo producto antes de validar', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 3),
    ]);

    const resultado = await servicio.reservar(
      [
        { idProducto: 1, cantidad: 2 },
        { idProducto: 1, cantidad: 2 },
      ],
      transaccion,
    );

    expect(resultado).toEqual({
      estado: 'stock-insuficiente',
      idProducto: 1,
      cantidadDisponible: 3,
    });
    expect(actualizarCantidad).not.toHaveBeenCalled();
  });

  it('reporta cero cuando el producto no tiene inventario', async () => {
    const { servicio, buscarPorProductos, actualizarCantidad } =
      crearServicio([]);

    const resultado = await servicio.reservar(
      [{ idProducto: 9, cantidad: 1 }],
      transaccion,
    );

    expect(buscarPorProductos).toHaveBeenCalledWith([9], transaccion, true);
    expect(resultado).toEqual({
      estado: 'stock-insuficiente',
      idProducto: 9,
      cantidadDisponible: 0,
    });
    expect(actualizarCantidad).not.toHaveBeenCalled();
  });
});

describe('InventarioService.restituir', () => {
  it('devuelve la cantidad al almacén del producto', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 10),
    ]);

    const resultado = await servicio.restituir(
      [{ idProducto: 1, cantidad: 2 }],
      transaccion,
    );

    expect(resultado).toEqual({ estado: 'restituido' });
    expect(actualizarCantidad).toHaveBeenCalledWith(1, 12, transaccion);
  });

  it('agrupa las líneas del mismo producto antes de restituir', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 10),
    ]);

    const resultado = await servicio.restituir(
      [
        { idProducto: 1, cantidad: 2 },
        { idProducto: 1, cantidad: 3 },
      ],
      transaccion,
    );

    expect(resultado).toEqual({ estado: 'restituido' });
    expect(actualizarCantidad).toHaveBeenCalledTimes(1);
    expect(actualizarCantidad).toHaveBeenCalledWith(1, 15, transaccion);
  });

  it('rechaza la restitución cuando el producto no tiene inventario', async () => {
    const { servicio, actualizarCantidad } = crearServicio([]);

    const resultado = await servicio.restituir(
      [{ idProducto: 9, cantidad: 1 }],
      transaccion,
    );

    expect(resultado).toEqual({
      estado: 'inventario-no-disponible',
      idProducto: 9,
    });
    expect(actualizarCantidad).not.toHaveBeenCalled();
  });

  it('no restituye nada si a un producto le falta el inventario', async () => {
    const { servicio, actualizarCantidad } = crearServicio([
      crearInventario(1, 1, 10),
    ]);

    const resultado = await servicio.restituir(
      [
        { idProducto: 1, cantidad: 2 },
        { idProducto: 2, cantidad: 1 },
      ],
      transaccion,
    );

    expect(resultado).toEqual({
      estado: 'inventario-no-disponible',
      idProducto: 2,
    });
    expect(actualizarCantidad).not.toHaveBeenCalled();
  });
});
