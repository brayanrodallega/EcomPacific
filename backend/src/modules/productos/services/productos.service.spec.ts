import { NotFoundException } from '@nestjs/common';
import { ProductosService } from './productos.service';
import { ProductoRepository } from '../repositories/producto.repository';
import { ProductoAdministrativoDto } from '../dto/producto-administrativo.dto';

function crearProducto(activo: boolean) {
  return {
    id: 1,
    nombre: 'Teclado Mecánico RGB',
    descripcion: 'Teclado de prueba',
    precio: 240000,
    imagenUrl: 'https://ejemplo.com/teclado.jpg',
    marca: 'EcomPacific',
    idCategoria: 1,
    activo,
    categoria: { id: 1, nombre: 'Tecnología' },
    inventarios: [
      {
        id: 1,
        idProducto: 1,
        idAlmacen: 1,
        ubicacionAlmacen: 'Almacén principal',
        cantidadDisponible: 15,
        stockMinimo: 5,
      },
    ],
  };
}

describe('ProductosService.cambiarVisibilidad', () => {
  it('desactiva el producto y devuelve el detalle administrativo', async () => {
    const actualizarVisibilidad = jest
      .fn()
      .mockResolvedValue(crearProducto(false));
    const repositorio = { actualizarVisibilidad } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio);

    const resultado = await servicio.cambiarVisibilidad(1, { activo: false });

    expect(actualizarVisibilidad).toHaveBeenCalledWith(1, false);
    expect(resultado).toBeInstanceOf(ProductoAdministrativoDto);
    expect(resultado.activo).toBe(false);
    expect(resultado.cantidadDisponible).toBe(15);
  });

  it('reactiva el producto sin alterar sus datos comerciales', async () => {
    const actualizarVisibilidad = jest
      .fn()
      .mockResolvedValue(crearProducto(true));
    const repositorio = { actualizarVisibilidad } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio);

    const resultado = await servicio.cambiarVisibilidad(1, { activo: true });

    expect(actualizarVisibilidad).toHaveBeenCalledWith(1, true);
    expect(resultado.activo).toBe(true);
    expect(resultado.precio).toBe(240000);
    expect(resultado.nombre).toBe('Teclado Mecánico RGB');
  });

  it('lanza NotFoundException cuando el producto no existe', async () => {
    const actualizarVisibilidad = jest.fn().mockResolvedValue(null);
    const repositorio = { actualizarVisibilidad } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio);

    await expect(
      servicio.cambiarVisibilidad(99, { activo: false }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
