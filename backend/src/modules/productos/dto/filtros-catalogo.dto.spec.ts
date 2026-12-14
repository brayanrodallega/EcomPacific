import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FiltrosCatalogoDto } from './filtros-catalogo.dto';

const OPCIONES_VALIDACION = {
  whitelist: true,
  forbidNonWhitelisted: true,
};

function crearFiltros(datos: Record<string, unknown>): FiltrosCatalogoDto {
  return plainToInstance(FiltrosCatalogoDto, datos);
}

describe('FiltrosCatalogoDto', () => {
  it('acepta una búsqueda y una categoría combinadas', async () => {
    const dto = crearFiltros({ buscar: 'teclado', idCategoria: '2' });

    await expect(validate(dto, OPCIONES_VALIDACION)).resolves.toHaveLength(0);
    expect(dto.buscar).toBe('teclado');
    expect(dto.idCategoria).toBe(2);
  });

  it('recorta los espacios del texto de búsqueda', async () => {
    const dto = crearFiltros({ buscar: '  Teclado  ' });

    expect(dto.buscar).toBe('Teclado');
  });

  it('ignora una búsqueda vacía y una categoría vacía', async () => {
    const dto = crearFiltros({ buscar: '   ', idCategoria: '' });

    await expect(validate(dto, OPCIONES_VALIDACION)).resolves.toHaveLength(0);
    expect(dto.buscar).toBeUndefined();
    expect(dto.idCategoria).toBeUndefined();
  });

  it('restaura el catálogo cuando no se envían filtros', async () => {
    const dto = crearFiltros({});

    await expect(validate(dto, OPCIONES_VALIDACION)).resolves.toHaveLength(0);
    expect(dto.buscar).toBeUndefined();
    expect(dto.idCategoria).toBeUndefined();
  });

  it('rechaza una categoría que no es un entero', async () => {
    const dto = crearFiltros({ idCategoria: 'tecnologia' });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza una categoría menor que 1', async () => {
    const dto = crearFiltros({ idCategoria: 0 });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza un texto de búsqueda demasiado largo', async () => {
    const dto = crearFiltros({ buscar: 'a'.repeat(151) });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza campos no permitidos', async () => {
    const dto = crearFiltros({ buscar: 'teclado', orden: 'precio' });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });
});
