import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Producto } from '@modules/productos/entities/producto.entity';
import { Pedido } from './pedido.entity';

@Table({
  tableName: 'detalle_pedido',
  timestamps: false,
})
export class DetallePedido extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'idDetalle', type: DataType.INTEGER })
  declare id: number;

  @ForeignKey(() => Pedido)
  @AllowNull(false)
  @Column({ field: 'idPedido', type: DataType.INTEGER })
  declare idPedido: number;

  @ForeignKey(() => Producto)
  @AllowNull(false)
  @Column({ field: 'idProducto', type: DataType.INTEGER })
  declare idProducto: number;

  @AllowNull(false)
  @Column({ field: 'nombreProducto', type: DataType.STRING(150) })
  declare nombreProducto: string;

  @AllowNull(false)
  @Column({ field: 'precioUnitario', type: DataType.DECIMAL(10, 2) })
  declare precioUnitario: number;

  @AllowNull(false)
  @Column({ field: 'cantidad', type: DataType.INTEGER })
  declare cantidad: number;

  @AllowNull(false)
  @Column({ field: 'subtotal', type: DataType.DECIMAL(12, 2) })
  declare subtotal: number;

  @BelongsTo(() => Pedido, 'idPedido')
  declare pedido?: Pedido;
}
