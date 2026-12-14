import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CrearPedidoDto } from '../dto/crear-pedido.dto';
import { CambiarEstadoPedidoDto } from '../dto/cambiar-estado-pedido.dto';
import { PedidoCreadoRespuestaDto } from '../dto/pedido-creado-respuesta.dto';
import {
  PedidoAdministrativoDto,
  PedidoDetalleAdministrativoDto,
} from '../dto/pedido-administrativo.dto';
import { PedidoRepository } from '../repositories/pedido.repository';

@Injectable()
export class PedidosService {
  constructor(private readonly repositorioPedido: PedidoRepository) {}

  async crear(dto: CrearPedidoDto): Promise<PedidoCreadoRespuestaDto> {
    const idsProductos = dto.items.map((item) => item.idProducto);

    if (new Set(idsProductos).size !== idsProductos.length) {
      throw new BadRequestException(
        'El pedido no puede repetir el mismo producto en dos líneas',
      );
    }

    const resultado = await this.repositorioPedido.crearPedido({
      codigoSolicitud: dto.codigoSolicitud ?? randomUUID(),
      nombreComprador: dto.nombreComprador,
      telefonoComprador: dto.telefonoComprador,
      items: dto.items,
    });

    switch (resultado.estado) {
      case 'creado':
      case 'existente':
        return PedidoCreadoRespuestaDto.desdeEntidad(resultado.pedido);
      case 'producto-no-encontrado':
        throw new BadRequestException(
          `El producto con ID ${resultado.idProducto} no existe`,
        );
      case 'producto-inactivo':
        throw new ConflictException(
          `El producto con ID ${resultado.idProducto} no está disponible`,
        );
      case 'stock-insuficiente':
        throw new ConflictException(
          `El producto con ID ${resultado.idProducto} solo tiene ${resultado.cantidadDisponible} unidades disponibles`,
        );
    }
  }

  async listar(): Promise<PedidoAdministrativoDto[]> {
    const pedidos = await this.repositorioPedido.listarTodos();
    return pedidos.map((pedido) => new PedidoAdministrativoDto(pedido));
  }

  async obtenerDetalle(id: number): Promise<PedidoDetalleAdministrativoDto> {
    const pedido = await this.repositorioPedido.buscarDetallePorId(id);

    if (!pedido) {
      throw new NotFoundException(`El pedido con ID ${id} no existe`);
    }

    return new PedidoDetalleAdministrativoDto(pedido);
  }

  async cambiarEstado(
    id: number,
    dto: CambiarEstadoPedidoDto,
    idUsuario: number,
  ): Promise<PedidoDetalleAdministrativoDto> {
    const resultado = await this.repositorioPedido.cambiarEstado(
      id,
      dto.estado,
      idUsuario,
    );

    switch (resultado.estado) {
      case 'actualizado':
        return new PedidoDetalleAdministrativoDto(resultado.pedido);
      case 'no-encontrado':
        throw new NotFoundException(`El pedido con ID ${id} no existe`);
      case 'estado-no-encontrado':
        throw new BadRequestException(
          `El estado ${resultado.estadoSolicitado} no existe`,
        );
      case 'transicion-invalida':
        throw new ConflictException(
          `No se puede cambiar el pedido de ${resultado.estadoActual} a ${resultado.estadoSolicitado}`,
        );
      case 'inventario-no-disponible':
        throw new ConflictException(
          `No se pudo restituir el inventario del producto ${resultado.idProducto}`,
        );
    }
  }
}
