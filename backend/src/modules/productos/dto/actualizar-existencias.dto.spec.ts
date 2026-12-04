import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ActualizarExistenciasDto } from './actualizar-existencias.dto';

describe('ActualizarExistenciasDto', () => {
  it('acepta cero existencias', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: 0,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('acepta un entero positivo', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: 15,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('convierte cadenas numéricas antes de validar', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: '12',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.cantidadDisponible).toBe(12);
  });

  it('rechaza existencias negativas', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: -1,
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza existencias decimales', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: 1.5,
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza la petición sin cantidadDisponible', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {});

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza un valor no numérico', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: 'muchas',
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
  });
});
