import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PedidosService } from './pedidos.service';
import { PedidoRepository } from '../repositories/pedido.repository';
import { Pedido } from '../entities/pedido.entity';
import { CrearPedidoDto } from '../dto/crear-pedido.dto';
import { CambiarEstadoPedidoDto } from '../dto/cambiar-estado-pedido.dto';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function pedidoDePrueba(): Pedido {
  return {
    id: 1,
    codigoSolicitud: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70',
    nombreComprador: 'Ana Pérez',
    telefonoComprador: '3001234567',
    total: 480000,
    estado: { nombre: 'pendiente' },
    fechaPedido: new Date('2026-12-09T15:00:00.000Z'),
    fechaActualizacion: new Date('2026-12-09T15:00:00.000Z'),
    detalles: [
      {
        idProducto: 1,
        nombreProducto: 'Teclado Mecánico RGB',
        precioUnitario: 240000,
        cantidad: 2,
        subtotal: 480000,
      },
    ],
  } as unknown as Pedido;
}

function crearDto(datos: Partial<CrearPedidoDto> = {}): CrearPedidoDto {
  return {
    nombreComprador: 'Ana Pérez',
    telefonoComprador: '3001234567',
    items: [{ idProducto: 1, cantidad: 2 }],
    ...datos,
  };
}

function crearServicio(resultado: unknown) {
  const crearPedido = jest.fn().mockResolvedValue(resultado);
  const repositorio = { crearPedido } as unknown as PedidoRepository;
  return { servicio: new PedidosService(repositorio), crearPedido };
}

describe('PedidosService.crear', () => {
  it('crea el pedido y devuelve el contrato sin datos de contacto', async () => {
    const { servicio, crearPedido } = crearServicio({
      estado: 'creado',
      pedido: pedidoDePrueba(),
    });

    const resultado = await servicio.crear(crearDto());

    expect(crearPedido).toHaveBeenCalledTimes(1);
    expect(resultado.id).toBe(1);
    expect(resultado.estado).toBe('pendiente');
    expect(resultado.total).toBe(480000);
    expect(resultado.detalles[0].nombreProducto).toBe('Teclado Mecánico RGB');
    expect(resultado).not.toHaveProperty('nombreComprador');
    expect(resultado).not.toHaveProperty('telefonoComprador');
  });

  it('genera un código de solicitud cuando el cliente no lo envía', async () => {
    const { servicio, crearPedido } = crearServicio({
      estado: 'creado',
      pedido: pedidoDePrueba(),
    });

    await servicio.crear(crearDto());

    const argumento = crearPedido.mock.calls[0][0];
    expect(argumento.codigoSolicitud).toMatch(UUID_V4);
  });

  it('reutiliza el código de solicitud enviado por el cliente', async () => {
    const { servicio, crearPedido } = crearServicio({
      estado: 'creado',
      pedido: pedidoDePrueba(),
    });

    await servicio.crear(
      crearDto({
        codigoSolicitud: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70',
      }),
    );

    expect(crearPedido.mock.calls[0][0].codigoSolicitud).toBe(
      '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70',
    );
  });

  it('devuelve el pedido existente cuando el código ya fue usado', async () => {
    const pedido = pedidoDePrueba();
    const { servicio, crearPedido } = crearServicio({
      estado: 'existente',
      pedido,
    });

    const resultado = await servicio.crear(crearDto());

    expect(crearPedido).toHaveBeenCalledTimes(1);
    expect(resultado.id).toBe(pedido.id);
    expect(resultado.codigoSolicitud).toBe(pedido.codigoSolicitud);
  });

  it('rechaza productos repetidos sin llamar al repositorio', async () => {
    const { servicio, crearPedido } = crearServicio({
      estado: 'creado',
      pedido: pedidoDePrueba(),
    });

    await expect(
      servicio.crear(
        crearDto({
          items: [
            { idProducto: 1, cantidad: 1 },
            { idProducto: 1, cantidad: 2 },
          ],
        }),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(crearPedido).not.toHaveBeenCalled();
  });

  it('responde 400 cuando el producto no existe', async () => {
    const { servicio } = crearServicio({
      estado: 'producto-no-encontrado',
      idProducto: 99,
    });

    await expect(servicio.crear(crearDto())).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('responde 409 cuando el producto está inactivo', async () => {
    const { servicio } = crearServicio({
      estado: 'producto-inactivo',
      idProducto: 1,
    });

    await expect(servicio.crear(crearDto())).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('responde 409 cuando no hay existencias suficientes', async () => {
    const { servicio } = crearServicio({
      estado: 'stock-insuficiente',
      idProducto: 1,
      cantidadDisponible: 1,
    });

    await expect(servicio.crear(crearDto())).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});

function pedidoConHistorial(): Pedido {
  return {
    ...pedidoDePrueba(),
    historial: [
      {
        estadoAnterior: { nombre: 'pendiente' },
        estadoNuevo: { nombre: 'confirmado' },
        idUsuario: 3,
        fechaCambio: new Date('2026-12-09T15:05:00.000Z'),
      },
      {
        estadoAnterior: null,
        estadoNuevo: { nombre: 'pendiente' },
        idUsuario: null,
        fechaCambio: new Date('2026-12-09T15:00:00.000Z'),
      },
    ],
  } as unknown as Pedido;
}

function crearServicioAdministrativo(opciones: {
  pedidos?: Pedido[];
  detalle?: Pedido | null;
}) {
  const listarTodos = jest.fn().mockResolvedValue(opciones.pedidos ?? []);
  const buscarDetallePorId = jest
    .fn()
    .mockResolvedValue(opciones.detalle ?? null);
  const repositorio = {
    listarTodos,
    buscarDetallePorId,
  } as unknown as PedidoRepository;
  return { servicio: new PedidosService(repositorio), listarTodos, buscarDetallePorId };
}

describe('PedidosService.listar', () => {
  it('devuelve los pedidos con sus datos de contacto', async () => {
    const pedido = pedidoDePrueba();
    const { servicio, listarTodos } = crearServicioAdministrativo({
      pedidos: [pedido],
    });

    const resultado = await servicio.listar();

    expect(listarTodos).toHaveBeenCalledTimes(1);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].nombreComprador).toBe('Ana Pérez');
    expect(resultado[0].telefonoComprador).toBe('3001234567');
    expect(resultado[0].total).toBe(480000);
  });

  it('devuelve una lista vacía cuando no hay pedidos', async () => {
    const { servicio, listarTodos } = crearServicioAdministrativo({
      pedidos: [],
    });

    await expect(servicio.listar()).resolves.toEqual([]);
    expect(listarTodos).toHaveBeenCalledTimes(1);
  });
});

describe('PedidosService.obtenerDetalle', () => {
  it('devuelve el detalle con contacto, líneas e historial cronológico', async () => {
    const { servicio, buscarDetallePorId } = crearServicioAdministrativo({
      detalle: pedidoConHistorial(),
    });

    const resultado = await servicio.obtenerDetalle(1);

    expect(buscarDetallePorId).toHaveBeenCalledWith(1);
    expect(resultado.nombreComprador).toBe('Ana Pérez');
    expect(resultado.telefonoComprador).toBe('3001234567');
    expect(resultado.detalles[0].nombreProducto).toBe('Teclado Mecánico RGB');
    expect(resultado.historial).toHaveLength(2);
    expect(resultado.historial[0].estadoNuevo).toBe('pendiente');
    expect(resultado.historial[1].estadoNuevo).toBe('confirmado');
  });

  it('incluye las transiciones disponibles desde el estado actual', async () => {
    const pedido = pedidoConHistorial();
    pedido.estado = {
      nombre: 'pendiente',
      transicionesSalientes: [
        { idEstadoDestino: 4, estadoDestino: { nombre: 'cancelado' } },
        { idEstadoDestino: 2, estadoDestino: { nombre: 'confirmado' } },
      ],
    } as unknown as Pedido['estado'];
    const { servicio } = crearServicioAdministrativo({ detalle: pedido });

    const resultado = await servicio.obtenerDetalle(1);

    expect(resultado.transicionesDisponibles).toEqual([
      'confirmado',
      'cancelado',
    ]);
  });

  it('devuelve transiciones vacías cuando el estado es final', async () => {
    const pedido = pedidoConHistorial();
    pedido.estado = {
      nombre: 'entregado',
      transicionesSalientes: [],
    } as unknown as Pedido['estado'];
    const { servicio } = crearServicioAdministrativo({ detalle: pedido });

    const resultado = await servicio.obtenerDetalle(1);

    expect(resultado.transicionesDisponibles).toEqual([]);
  });

  it('lanza 404 cuando el pedido no existe', async () => {
    const { servicio } = crearServicioAdministrativo({ detalle: null });

    await expect(servicio.obtenerDetalle(99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

function crearServicioEstados(resultado: unknown) {
  const cambiarEstado = jest.fn().mockResolvedValue(resultado);
  const repositorio = { cambiarEstado } as unknown as PedidoRepository;
  return { servicio: new PedidosService(repositorio), cambiarEstado };
}

function dtoEstado(estado: string): CambiarEstadoPedidoDto {
  return { estado };
}

describe('PedidosService.cambiarEstado', () => {
  it('devuelve el pedido actualizado con su historial', async () => {
    const pedido = pedidoConHistorial();
    pedido.estado = { nombre: 'confirmado' } as Pedido['estado'];
    const { servicio, cambiarEstado } = crearServicioEstados({
      estado: 'actualizado',
      pedido,
    });

    const resultado = await servicio.cambiarEstado(
      1,
      dtoEstado('confirmado'),
      3,
    );

    expect(cambiarEstado).toHaveBeenCalledWith(
      1,
      'confirmado',
      3,
    );
    expect(resultado.estado).toBe('confirmado');
    expect(resultado.historial).toHaveLength(2);
  });

  it('lanza 404 cuando el pedido no existe', async () => {
    const { servicio } = crearServicioEstados({ estado: 'no-encontrado' });

    await expect(
      servicio.cambiarEstado(99, dtoEstado('confirmado'), 3),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lanza 400 cuando el estado no existe en la base de datos', async () => {
    const { servicio } = crearServicioEstados({
      estado: 'estado-no-encontrado',
      estadoSolicitado: 'enviado',
    });

    await expect(
      servicio.cambiarEstado(1, dtoEstado('enviado'), 3),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lanza 409 cuando la transición no es válida', async () => {
    const { servicio } = crearServicioEstados({
      estado: 'transicion-invalida',
      estadoActual: 'entregado',
      estadoSolicitado: 'cancelado',
    });

    await expect(
      servicio.cambiarEstado(1, dtoEstado('cancelado'), 3),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lanza 409 cuando no se puede restituir el inventario', async () => {
    const { servicio } = crearServicioEstados({
      estado: 'inventario-no-disponible',
      idProducto: 1,
    });

    await expect(
      servicio.cambiarEstado(1, dtoEstado('cancelado'), 3),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
