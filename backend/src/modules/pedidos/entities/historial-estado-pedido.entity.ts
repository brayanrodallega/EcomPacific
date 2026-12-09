import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Default,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Pedido } from './pedido.entity';

@Table({
  tableName: 'historial_estado_pedido',
  timestamps: false,
})
export class HistorialEstadoPedido extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'idHistorial', type: DataType.INTEGER })
  declare id: number;

  @ForeignKey(() => Pedido)
  @AllowNull(false)
  @Column({ field: 'idPedido', type: DataType.INTEGER })
  declare idPedido: number;

  @AllowNull(true)
  @Column({ field: 'estadoAnterior', type: DataType.STRING(20) })
  declare estadoAnterior: string | null;

  @AllowNull(false)
  @Column({ field: 'estadoNuevo', type: DataType.STRING(20) })
  declare estadoNuevo: string;

  @AllowNull(true)
  @Column({ field: 'idUsuario', type: DataType.INTEGER })
  declare idUsuario: number | null;

  @AllowNull(false)
  @Default(DataType.NOW)
  @Column({ field: 'fechaCambio', type: DataType.DATE })
  declare fechaCambio: Date;

  @BelongsTo(() => Pedido, 'idPedido')
  declare pedido?: Pedido;
}
