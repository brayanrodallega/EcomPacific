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

  it('normaliza espacios y mayúsculas', async () => {
    const dto = crearDto({ estado: '  Confirmado ' });

    await expect(validate(dto, OPCIONES_VALIDACION)).resolves.toHaveLength(0);
    expect(dto.estado).toBe('confirmado');
  });

  it.each([
    ['vacío', ''],
    ['solo espacios', '   '],
    ['numérico', 2],
    ['booleano', true],
    ['más de 50 caracteres', 'a'.repeat(51)],
  ])('rechaza un estado %s', async (_caso, estado) => {
    const dto = crearDto({ estado });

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
