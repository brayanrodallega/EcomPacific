import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Unique,
  HasMany,
} from 'sequelize-typescript';
import { TransicionEstadoPedido } from './transicion-estado-pedido.entity';

@Table({
  tableName: 'estado_pedido',
  timestamps: false,
})
export class EstadoPedido extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'idEstadoPedido', type: DataType.INTEGER })
  declare id: number;

  @Unique
  @AllowNull(false)
  @Column({ field: 'nombre', type: DataType.STRING(50) })
  declare nombre: string;

  @HasMany(() => TransicionEstadoPedido, 'idEstadoOrigen')
  declare transicionesSalientes?: TransicionEstadoPedido[];
}
