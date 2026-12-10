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
import { EstadoPedido } from './estado-pedido.entity';

@Table({
  tableName: 'transicion_estado_pedido',
  timestamps: false,
  indexes: [
    {
      name: 'uq_transicion_estado_pedido',
      unique: true,
      fields: ['idEstadoOrigen', 'idEstadoDestino'],
    },
  ],
})
export class TransicionEstadoPedido extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'idTransicion', type: DataType.INTEGER })
  declare id: number;

  @ForeignKey(() => EstadoPedido)
  @AllowNull(false)
  @Column({ field: 'idEstadoOrigen', type: DataType.INTEGER })
  declare idEstadoOrigen: number;

  @ForeignKey(() => EstadoPedido)
  @AllowNull(false)
  @Column({ field: 'idEstadoDestino', type: DataType.INTEGER })
  declare idEstadoDestino: number;

  @BelongsTo(() => EstadoPedido, 'idEstadoOrigen')
  declare estadoOrigen?: EstadoPedido;

  @BelongsTo(() => EstadoPedido, 'idEstadoDestino')
  declare estadoDestino?: EstadoPedido;
}
