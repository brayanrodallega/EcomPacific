import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Default,
  Unique,
  HasMany,
} from 'sequelize-typescript';
import { EstadoPedido } from '../enums/estado-pedido.enum';
import { DetallePedido } from './detalle-pedido.entity';
import { HistorialEstadoPedido } from './historial-estado-pedido.entity';

@Table({
  tableName: 'pedido',
  timestamps: false,
})
export class Pedido extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'idPedido', type: DataType.INTEGER })
  declare id: number;

  @Unique
  @AllowNull(false)
  @Column({ field: 'codigoSolicitud', type: DataType.UUID })
  declare codigoSolicitud: string;

  @AllowNull(false)
  @Column({ field: 'nombreComprador', type: DataType.STRING(150) })
  declare nombreComprador: string;

  @AllowNull(false)
  @Column({ field: 'telefonoComprador', type: DataType.STRING(30) })
  declare telefonoComprador: string;

  @AllowNull(false)
  @Column({ field: 'total', type: DataType.DECIMAL(12, 2) })
  declare total: number;

  @AllowNull(false)
  @Default(EstadoPedido.PENDIENTE)
  @Column({
    field: 'estado',
    type: DataType.ENUM(...Object.values(EstadoPedido)),
  })
  declare estado: EstadoPedido;

  @AllowNull(false)
  @Default(DataType.NOW)
  @Column({ field: 'fechaPedido', type: DataType.DATE })
  declare fechaPedido: Date;

  @AllowNull(false)
  @Default(DataType.NOW)
  @Column({ field: 'fechaActualizacion', type: DataType.DATE })
  declare fechaActualizacion: Date;

  @HasMany(() => DetallePedido, 'idPedido')
  declare detalles?: DetallePedido[];

  @HasMany(() => HistorialEstadoPedido, 'idPedido')
  declare historial?: HistorialEstadoPedido[];
}
