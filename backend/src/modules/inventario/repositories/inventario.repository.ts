import { Injectable, Inject } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Op, Transaction } from 'sequelize';
import { Inventario } from '../entities/inventario.entity';

export interface ItemInventario {
  idProducto: number;
  cantidad: number;
}

@Injectable()
export class InventarioRepository {
  constructor(
    @Inject(getModelToken(Inventario))
    private readonly modeloInventario: typeof Inventario,
  ) {}

  async buscarPorProductos(
    idsProductos: number[],
    transaccion?: Transaction,
    bloquear = false,
  ): Promise<Inventario[]> {
    if (idsProductos.length === 0) {
      return [];
    }

    return this.modeloInventario.findAll({
      where: { idProducto: { [Op.in]: idsProductos } },
      order: [
        ['idProducto', 'ASC'],
        ['id', 'ASC'],
      ],
      transaction: transaccion,
      lock: bloquear && transaccion ? transaccion.LOCK.UPDATE : undefined,
    });
  }

  async actualizarCantidad(
    idInventario: number,
    cantidadDisponible: number,
    transaccion: Transaction,
  ): Promise<void> {
    await this.modeloInventario.update(
      { cantidadDisponible } as never,
      {
        where: { id: idInventario },
        transaction: transaccion,
      },
    );
  }
}
