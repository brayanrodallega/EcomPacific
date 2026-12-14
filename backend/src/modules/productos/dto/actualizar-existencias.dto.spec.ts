import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ActualizarExistenciasDto } from './actualizar-existencias.dto';

describe('ActualizarExistenciasDto', () => {
  it('rechaza cambios sin existencias originales', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, { cantidadDisponible: 4 });
    expect((await validate(dto)).map(error => error.property)).toContain('cantidadDisponibleEsperada');
  });

  it('acepta cero existencias', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: 0,
      cantidadDisponibleEsperada: 10,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('acepta un entero positivo', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: 15,
      cantidadDisponibleEsperada: 10,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('convierte cadenas numéricas antes de validar', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: '12',
      cantidadDisponibleEsperada: 10,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.cantidadDisponible).toBe(12);
  });

  it('acepta la cadena "0"', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: '0',
      cantidadDisponibleEsperada: 10,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.cantidadDisponible).toBe(0);
  });

  it('rechaza la cadena vacía sin convertirla a 0', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: '',
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
    expect(dto.cantidadDisponible).toBe('');
  });

  it('rechaza una cadena con solo espacios sin convertirla a 0', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: '   ',
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
    expect(dto.cantidadDisponible).toBe('   ');
  });

  it('rechaza el booleano false sin convertirlo a 0', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: false,
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
    expect(dto.cantidadDisponible).toBe(false);
  });

  it('rechaza el booleano true sin convertirlo a 1', async () => {
    const dto = plainToInstance(ActualizarExistenciasDto, {
      cantidadDisponible: true,
    });

    const errores = await validate(dto);

    expect(errores.length).toBeGreaterThan(0);
    expect(dto.cantidadDisponible).toBe(true);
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
