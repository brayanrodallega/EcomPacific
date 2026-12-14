import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ActualizarProductoDto } from './actualizar-producto.dto';
import { CrearProductoDto } from './crear-producto.dto';

const pipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  forbidNonWhitelisted: true,
});

function validarActualizacion(datos: Record<string, unknown>) {
  return pipe.transform(datos, {
    type: 'body',
    metatype: ActualizarProductoDto,
  });
}

function validarCreacion(datos: Record<string, unknown>) {
  return pipe.transform(datos, { type: 'body', metatype: CrearProductoDto });
}

const productoValido = {
  nombre: 'Mouse inalámbrico',
  precio: 50000,
  imagenUrl: 'https://ejemplo.com/mouse.jpg',
  idCategoria: 1,
  cantidadDisponible: 5,
};

describe('ActualizarProductoDto', () => {
  it.each([
    'nombre',
    'precio',
    'imagenUrl',
    'idCategoria',
    'activo',
    'cantidadDisponible',
    'stockMinimo',
    'idAlmacen',
  ])('rechaza %s en null', async (campo) => {
    await expect(
      validarActualizacion({ [campo]: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each(['descripcion', 'marca', 'ubicacionAlmacen'])(
    'acepta %s en null para vaciarlo',
    async (campo) => {
      const dto = await validarActualizacion({ [campo]: null });

      expect(dto[campo]).toBeNull();
    },
  );

  it('requiere existencias originales solo si se ajusta la cantidad', async () => {
    await expect(validarActualizacion({ cantidadDisponible: 4 })).rejects.toThrow();
    await expect(validarActualizacion({ cantidadDisponible: 4, cantidadDisponibleEsperada: 3 })).resolves.toMatchObject({ cantidadDisponibleEsperada: 3 });
  });

  it('acepta una edición parcial sin los demás campos', async () => {
    const dto = await validarActualizacion({ precio: '255000' });

    expect(dto.precio).toBe(255000);
    expect(dto).not.toHaveProperty('nombre');
  });

  it('sigue aplicando las reglas de creación a los valores enviados', async () => {
    await expect(
      validarActualizacion({ precio: 0 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('CrearProductoDto con campos opcionales', () => {
  it('acepta omitir activo, stockMinimo e idAlmacen', async () => {
    await expect(validarCreacion(productoValido)).resolves.toBeInstanceOf(
      CrearProductoDto,
    );
  });

  it.each(['activo', 'stockMinimo', 'idAlmacen'])(
    'rechaza %s en null en lugar de usar el valor por defecto',
    async (campo) => {
      await expect(
        validarCreacion({ ...productoValido, [campo]: null }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );
});
