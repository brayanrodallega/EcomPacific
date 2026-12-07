import { ProductoRespuestaDto } from './producto-respuesta.dto';

function crearProducto(activo: boolean, cantidades: number[]) {
  return {
    id: 1,
    nombre: 'Teclado Mecánico RGB',
    imagenUrl: 'https://ejemplo.com/teclado.jpg',
    precio: 240000,
    activo,
    inventarios: cantidades.map((cantidadDisponible, indice) => ({
      id: indice + 1,
      cantidadDisponible,
    })),
  } as never;
}

describe('ProductoRespuestaDto', () => {
  it('expone id, precio y cantidad disponible para el catálogo', () => {
    const dto = ProductoRespuestaDto.desdeEntidad(crearProducto(true, [15]));

    expect(dto.id).toBe(1);
    expect(dto.precio).toBe(240000);
    expect(dto.cantidadDisponible).toBe(15);
    expect(dto.disponible).toBe(true);
  });

  it('marca agotado cuando el stock es cero', () => {
    const dto = ProductoRespuestaDto.desdeEntidad(crearProducto(true, [0]));

    expect(dto.cantidadDisponible).toBe(0);
    expect(dto.disponible).toBe(false);
  });

  it('suma las existencias de todos los almacenes', () => {
    const dto = ProductoRespuestaDto.desdeEntidad(crearProducto(true, [5, 7]));

    expect(dto.cantidadDisponible).toBe(12);
    expect(dto.disponible).toBe(true);
  });

  it('marca no disponible un producto inactivo aunque tenga stock', () => {
    const dto = ProductoRespuestaDto.desdeEntidad(crearProducto(false, [15]));

    expect(dto.cantidadDisponible).toBe(15);
    expect(dto.disponible).toBe(false);
  });
});
