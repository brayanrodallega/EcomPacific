import { BadRequestException, ConflictException } from '@nestjs/common';
import { PedidosService } from './pedidos.service';
import { PedidoRepository } from '../repositories/pedido.repository';
import { Pedido } from '../entities/pedido.entity';
import { EstadoPedido } from '../enums/estado-pedido.enum';
import { CrearPedidoDto } from '../dto/crear-pedido.dto';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function pedidoDePrueba(): Pedido {
  return {
    id: 1,
    codigoSolicitud: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70',
    nombreComprador: 'Ana Pérez',
    telefonoComprador: '3001234567',
    total: 480000,
    estado: EstadoPedido.PENDIENTE,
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
    expect(resultado.estado).toBe(EstadoPedido.PENDIENTE);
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
