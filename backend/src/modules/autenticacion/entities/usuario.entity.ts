import { AllowNull, AutoIncrement, Column, DataType, Default, Model, PrimaryKey, Table } from 'sequelize-typescript';

@Table({ tableName: 'usuarios', timestamps: false })
export class Usuario extends Model {
  @PrimaryKey @AutoIncrement @Column({ type: DataType.INTEGER })
  declare id: number;

  @AllowNull(false) @Column({ type: DataType.STRING(255), unique: true })
  declare email: string;

  @AllowNull(false) @Column({ type: DataType.STRING(255) })
  declare password: string;

  @AllowNull(false) @Column({ type: DataType.STRING(100) })
  declare nombre: string;

  @AllowNull(false) @Column({ type: DataType.ENUM('ADMIN', 'VENDEDOR', 'CLIENTE') })
  declare rol: 'ADMIN' | 'VENDEDOR' | 'CLIENTE';

  @AllowNull(false) @Default(true) @Column({ type: DataType.BOOLEAN })
  declare activo: boolean;

  @AllowNull(false) @Default(0) @Column({ field: 'intentos_login', type: DataType.INTEGER })
  declare intentosLogin: number;

  @AllowNull(true) @Column({ field: 'bloqueado_hasta', type: DataType.DATE })
  declare bloqueadoHasta: Date | null;

  @AllowNull(true) @Column({ field: 'refresh_token', type: DataType.TEXT })
  declare refreshToken: string | null;
}
