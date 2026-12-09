import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CrearPedidoDto } from './crear-pedido.dto';

const OPCIONES_VALIDACION = {
  whitelist: true,
  forbidNonWhitelisted: true,
};

function crearPedido(datos: Partial<CrearPedidoDto> = {}): CrearPedidoDto {
  return plainToInstance(CrearPedidoDto, {
    nombreComprador: 'Ana Pérez',
    telefonoComprador: '3001234567',
    items: [{ idProducto: 1, cantidad: 2 }],
    ...datos,
  });
}

describe('CrearPedidoDto', () => {
  it('acepta un pedido válido', async () => {
    const dto = crearPedido();

    await expect(
      validate(dto, OPCIONES_VALIDACION),
    ).resolves.toHaveLength(0);
  });

  it('convierte identificadores y cantidades numéricas antes de validar', async () => {
    const dto = crearPedido({
      items: [{ idProducto: '1', cantidad: '3' }] as unknown as CrearPedidoDto['items'],
    });

    await expect(
      validate(dto, OPCIONES_VALIDACION),
    ).resolves.toHaveLength(0);
    expect(dto.items[0].idProducto).toBe(1);
    expect(dto.items[0].cantidad).toBe(3);
  });

  it('rechaza un pedido sin productos', async () => {
    const dto = crearPedido({ items: [] });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza cantidad cero', async () => {
    const dto = crearPedido({
      items: [{ idProducto: 1, cantidad: 0 }],
    });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza cantidad negativa', async () => {
    const dto = crearPedido({
      items: [{ idProducto: 1, cantidad: -1 }],
    });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza cantidad decimal', async () => {
    const dto = crearPedido({
      items: [{ idProducto: 1, cantidad: 1.5 }],
    });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza cantidad vacía o con solo espacios', async () => {
    for (const cantidad of ['', '   ']) {
      const dto = crearPedido({
        items: [{ idProducto: 1, cantidad: cantidad as unknown as number }],
      });

      const errores = await validate(dto, OPCIONES_VALIDACION);

      expect(errores.length).toBeGreaterThan(0);
      expect(dto.items[0].cantidad).toBe(cantidad);
    }
  });

  it('rechaza cantidad booleana sin convertirla a 1', async () => {
    const dto = crearPedido({
      items: [{ idProducto: 1, cantidad: true as unknown as number }],
    });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
    expect(dto.items[0].cantidad).toBe(true);
  });

  it('rechaza un producto sin identificador válido', async () => {
    const dto = crearPedido({
      items: [{ idProducto: 0, cantidad: 1 }],
    });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza el pedido sin nombre o sin teléfono', async () => {
    for (const datos of [
      { nombreComprador: '' },
      { telefonoComprador: '' },
    ]) {
      const dto = crearPedido(datos as Partial<CrearPedidoDto>);

      const errores = await validate(dto, OPCIONES_VALIDACION);

      expect(errores.length).toBeGreaterThan(0);
    }
  });

  it('rechaza un teléfono con formato inválido', async () => {
    const dto = crearPedido({ telefonoComprador: 'abc' });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('acepta un código de solicitud UUID', async () => {
    const dto = crearPedido({
      codigoSolicitud: '3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70',
    });

    await expect(
      validate(dto, OPCIONES_VALIDACION),
    ).resolves.toHaveLength(0);
  });

  it('rechaza un código de solicitud que no es UUID', async () => {
    const dto = crearPedido({ codigoSolicitud: 'reintento-1' });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });

  it('rechaza campos no permitidos como total o precio', async () => {
    const dto = plainToInstance(CrearPedidoDto, {
      nombreComprador: 'Ana Pérez',
      telefonoComprador: '3001234567',
      items: [{ idProducto: 1, cantidad: 2 }],
      total: 1,
    });

    const errores = await validate(dto, OPCIONES_VALIDACION);

    expect(errores.length).toBeGreaterThan(0);
  });
});
