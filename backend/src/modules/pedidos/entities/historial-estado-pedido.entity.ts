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
import { EstadoPedido } from './estado-pedido.entity';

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

  @ForeignKey(() => EstadoPedido)
  @AllowNull(true)
  @Column({ field: 'idEstadoAnterior', type: DataType.INTEGER })
  declare idEstadoAnterior: number | null;

  @ForeignKey(() => EstadoPedido)
  @AllowNull(false)
  @Column({ field: 'idEstadoNuevo', type: DataType.INTEGER })
  declare idEstadoNuevo: number;

  @BelongsTo(() => EstadoPedido, 'idEstadoAnterior')
  declare estadoAnterior?: EstadoPedido | null;

  @BelongsTo(() => EstadoPedido, 'idEstadoNuevo')
  declare estadoNuevo?: EstadoPedido;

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
