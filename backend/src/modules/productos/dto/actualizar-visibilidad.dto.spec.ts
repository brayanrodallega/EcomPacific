import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ActualizarVisibilidadDto } from './actualizar-visibilidad.dto';

describe('ActualizarVisibilidadDto', () => {
  it('acepta un valor booleano', async () => {
    const dto = plainToInstance(ActualizarVisibilidadDto, { activo: false });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rechaza un valor que no es booleano', async () => {
    const dto = plainToInstance(ActualizarVisibilidadDto, {
      activo: 'inactivo',
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza la petición sin el campo activo', async () => {
    const dto = plainToInstance(ActualizarVisibilidadDto, {});

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
  });
});
