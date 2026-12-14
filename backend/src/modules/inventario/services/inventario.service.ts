import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { Inventario } from '../entities/inventario.entity';
import {
  InventarioRepository,
  ItemInventario,
} from '../repositories/inventario.repository';

export type ResultadoReservaInventario =
  | { estado: 'reservado' }
  | {
      estado: 'stock-insuficiente';
      idProducto: number;
      cantidadDisponible: number;
    };

export type ResultadoRestitucionInventario =
  | { estado: 'restituido' }
  | { estado: 'inventario-no-disponible'; idProducto: number };

@Injectable()
export class InventarioService {
  constructor(
    private readonly repositorioInventario: InventarioRepository,
  ) {}

  async reservar(
    items: ItemInventario[],
    transaccion: Transaction,
  ): Promise<ResultadoReservaInventario> {
    const cantidades = this.agruparCantidades(items);
    const idsProductos = [...cantidades.keys()].sort((a, b) => a - b);

    const inventarios = await this.repositorioInventario.buscarPorProductos(
      idsProductos,
      transaccion,
      true,
    );

    const inventariosPorProducto = this.agruparPorProducto(inventarios);

    for (const idProducto of idsProductos) {
      const disponible = this.sumarDisponible(
        inventariosPorProducto.get(idProducto) ?? [],
      );
      const solicitado = cantidades.get(idProducto) ?? 0;

      if (disponible < solicitado) {
        return {
          estado: 'stock-insuficiente',
          idProducto,
          cantidadDisponible: disponible,
        };
      }
    }

    for (const idProducto of idsProductos) {
      await this.descontar(
        idProducto,
        cantidades.get(idProducto) ?? 0,
        inventariosPorProducto.get(idProducto) ?? [],
        transaccion,
      );
    }

    return { estado: 'reservado' };
  }

  async restituir(
    items: ItemInventario[],
    transaccion: Transaction,
  ): Promise<ResultadoRestitucionInventario> {
    const cantidades = this.agruparCantidades(items);
    const idsProductos = [...cantidades.keys()].sort((a, b) => a - b);

    if (idsProductos.length === 0) {
      return { estado: 'restituido' };
    }

    const inventarios = await this.repositorioInventario.buscarPorProductos(
      idsProductos,
      transaccion,
      true,
    );

    const inventariosPorProducto = new Map<number, Inventario>();

    for (const inventario of inventarios) {
      if (!inventariosPorProducto.has(inventario.idProducto)) {
        inventariosPorProducto.set(inventario.idProducto, inventario);
      }
    }

    // Se valida el inventario de todos los productos antes de escribir: si a
    // alguno le falta el registro, no se restituye nada y la transaccion no
    // queda con devoluciones parciales.
    for (const idProducto of idsProductos) {
      if (!inventariosPorProducto.has(idProducto)) {
        return { estado: 'inventario-no-disponible', idProducto };
      }
    }

    for (const idProducto of idsProductos) {
      const inventario = inventariosPorProducto.get(idProducto) as Inventario;
      const cantidad = cantidades.get(idProducto) ?? 0;

      await this.repositorioInventario.actualizarCantidad(
        inventario.id,
        Number(inventario.cantidadDisponible) + cantidad,
        transaccion,
      );
    }

    return { estado: 'restituido' };
  }

  private agruparCantidades(items: ItemInventario[]): Map<number, number> {
    const cantidades = new Map<number, number>();

    for (const item of items) {
      cantidades.set(
        item.idProducto,
        (cantidades.get(item.idProducto) ?? 0) + item.cantidad,
      );
    }

    return cantidades;
  }

  private agruparPorProducto(
    inventarios: Inventario[],
  ): Map<number, Inventario[]> {
    const agrupados = new Map<number, Inventario[]>();

    for (const inventario of inventarios) {
      const lista = agrupados.get(inventario.idProducto) ?? [];
      lista.push(inventario);
      agrupados.set(inventario.idProducto, lista);
    }

    return agrupados;
  }

  private sumarDisponible(inventarios: Inventario[]): number {
    return inventarios.reduce(
      (total, inventario) =>
        total + Number(inventario.cantidadDisponible || 0),
      0,
    );
  }

  private async descontar(
    idProducto: number,
    cantidad: number,
    inventarios: Inventario[],
    transaccion: Transaction,
  ): Promise<void> {
    let restante = cantidad;

    for (const inventario of inventarios) {
      if (restante <= 0) {
        break;
      }

      const disponible = Number(inventario.cantidadDisponible);
      const descontar = Math.min(disponible, restante);

      if (descontar <= 0) {
        continue;
      }

      const nuevaCantidad = disponible - descontar;

      await this.repositorioInventario.actualizarCantidad(
        inventario.id,
        nuevaCantidad,
        transaccion,
      );

      inventario.cantidadDisponible = nuevaCantidad;
      restante -= descontar;
    }
  }
}
