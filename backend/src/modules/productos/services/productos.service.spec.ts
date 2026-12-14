import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ProductosService } from './productos.service';
import { ProductoRepository } from '../repositories/producto.repository';
import { CategoriasService } from '@modules/categorias/services/categorias.service';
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
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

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
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    const resultado = await servicio.cambiarVisibilidad(1, { activo: true });

    expect(actualizarVisibilidad).toHaveBeenCalledWith(1, true);
    expect(resultado.activo).toBe(true);
    expect(resultado.precio).toBe(240000);
    expect(resultado.nombre).toBe('Teclado Mecánico RGB');
  });

  it('lanza NotFoundException cuando el producto no existe', async () => {
    const actualizarVisibilidad = jest.fn().mockResolvedValue(null);
    const repositorio = { actualizarVisibilidad } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    await expect(
      servicio.cambiarVisibilidad(99, { activo: false }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('ProductosService.ajustarExistencias', () => {
  it('actualiza las unidades y devuelve el detalle administrativo', async () => {
    const producto = crearProducto(true);
    producto.inventarios[0].cantidadDisponible = 0;
    const actualizarExistencias = jest
      .fn()
      .mockResolvedValue({ estado: 'actualizado', producto });
    const repositorio = { actualizarExistencias } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    const resultado = await servicio.ajustarExistencias(1, {
      cantidadDisponible: 0,
      cantidadDisponibleEsperada: 15,
    });

    expect(actualizarExistencias).toHaveBeenCalledWith(1, 0, 15);
    expect(resultado.cantidadDisponible).toBe(0);
    expect(resultado.activo).toBe(true);
    expect(resultado.precio).toBe(240000);
  });

  it('lanza NotFoundException cuando el producto no existe', async () => {
    const actualizarExistencias = jest
      .fn()
      .mockResolvedValue({ estado: 'producto-no-encontrado' });
    const repositorio = { actualizarExistencias } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    await expect(
      servicio.ajustarExistencias(99, { cantidadDisponible: 5, cantidadDisponibleEsperada: 15 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un ajuste basado en existencias antiguas', async () => {
    const actualizarExistencias = jest.fn().mockResolvedValue({ estado: 'existencias-desactualizadas' });
    const servicio = new ProductosService({ actualizarExistencias } as unknown as ProductoRepository, {} as CategoriasService);
    await expect(servicio.ajustarExistencias(1, {
      cantidadDisponible: 20, cantidadDisponibleEsperada: 15,
    })).rejects.toBeInstanceOf(ConflictException);
  });

  it('lanza ConflictException cuando el producto no tiene inventario', async () => {
    const actualizarExistencias = jest
      .fn()
      .mockResolvedValue({ estado: 'inventario-no-encontrado' });
    const repositorio = { actualizarExistencias } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    await expect(
      servicio.ajustarExistencias(1, { cantidadDisponible: 5, cantidadDisponibleEsperada: 15 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('ProductosService con CategoriasService', () => {
  const datosCreacion = {
    nombre: 'Mouse',
    precio: 50000,
    imagenUrl: 'https://ejemplo.com/mouse.jpg',
    idCategoria: 99,
    cantidadDisponible: 5,
  };

  it('rechaza crear un producto con una categoría inexistente', async () => {
    const crearConInventario = jest.fn();
    const existe = jest.fn().mockResolvedValue(false);
    const servicio = new ProductosService(
      { crearConInventario } as unknown as ProductoRepository,
      { existe } as unknown as CategoriasService,
    );

    await expect(servicio.crear(datosCreacion)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(existe).toHaveBeenCalledWith(99);
    expect(crearConInventario).not.toHaveBeenCalled();
  });

  it('rechaza cambiar a una categoría inexistente sin tocar el producto', async () => {
    const actualizarConInventario = jest.fn();
    const existe = jest.fn().mockResolvedValue(false);
    const servicio = new ProductosService(
      { actualizarConInventario } as unknown as ProductoRepository,
      { existe } as unknown as CategoriasService,
    );

    await expect(
      servicio.actualizar(1, { idCategoria: 99 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(actualizarConInventario).not.toHaveBeenCalled();
  });
});

describe('ProductosService.obtenerTodos', () => {
  it('pasa la búsqueda y la categoría al repositorio', async () => {
    const obtenerTodosActivos = jest.fn().mockResolvedValue([crearProducto(true)]);
    const repositorio = { obtenerTodosActivos } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    const resultado = await servicio.obtenerTodos({
      buscar: 'teclado',
      idCategoria: 1,
    });

    expect(obtenerTodosActivos).toHaveBeenCalledWith({
      buscar: 'teclado',
      idCategoria: 1,
    });
    expect(resultado).toHaveLength(1);
    expect(resultado[0].categoria).toBe('Tecnología');
  });

  it('restaura el catálogo completo cuando no hay filtros', async () => {
    const obtenerTodosActivos = jest.fn().mockResolvedValue([crearProducto(true)]);
    const repositorio = { obtenerTodosActivos } as unknown as ProductoRepository;
    const servicio = new ProductosService(repositorio, {} as CategoriasService);

    await servicio.obtenerTodos({});

    expect(obtenerTodosActivos).toHaveBeenCalledWith({
      buscar: undefined,
      idCategoria: undefined,
    });
  });
});
