import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CambiarEstadoPedidoDto } from './cambiar-estado-pedido.dto';

const OPCIONES_VALIDACION = {
  whitelist: true,
  forbidNonWhitelisted: true,
};

function crearDto(datos: Record<string, unknown> = {}): CambiarEstadoPedidoDto {
  return plainToInstance(CambiarEstadoPedidoDto, datos);
}

describe('CambiarEstadoPedidoDto', () => {
  it.each(['confirmado', 'entregado', 'cancelado'])(
    'acepta el estado %s',
    async (estado) => {
      const dto = crearDto({ estado });

      await expect(
        validate(dto, OPCIONES_VALIDACION),
      ).resolves.toHaveLength(0);
    },
  );

  it('rechaza volver a pendiente', async () => {
    const dto = crearDto({ estado: 'pendiente' });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza un estado inexistente', async () => {
    const dto = crearDto({ estado: 'enviado' });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza la petición sin estado', async () => {
    const dto = crearDto({});

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza campos extra', async () => {
    const dto = crearDto({ estado: 'confirmado', idUsuario: 1 });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });
});
