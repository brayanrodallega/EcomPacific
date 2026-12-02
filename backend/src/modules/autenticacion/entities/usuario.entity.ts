import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  Unique,
  AllowNull,
  Default,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';

export enum RolUsuario {
  ADMIN = 'ADMIN',
  VENDEDOR = 'VENDEDOR',
  CLIENTE = 'CLIENTE',
}

@Table({
  tableName: 'usuarios',
  timestamps: true,
  underscored: true,
})
export class Usuario extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number;

  @Unique
  @AllowNull(false)
  @Column(DataType.STRING(255))
  declare email: string;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  declare password: string;

  @AllowNull(false)
  @Column(DataType.STRING(100))
  declare nombre: string;

  @AllowNull(false)
  @Default(RolUsuario.CLIENTE)
  @Column(DataType.ENUM(...Object.values(RolUsuario)))
  declare rol: RolUsuario;

  @AllowNull(false)
  @Default(true)
  @Column(DataType.BOOLEAN)
  declare activo: boolean;

  @AllowNull(false)
  @Default(0)
  @Column({ field: 'intentos_login', type: DataType.INTEGER })
  declare intentosLogin: number;

  @AllowNull(true)
  @Column({ field: 'ultimo_login_fallido', type: DataType.DATE })
  declare ultimoLoginFallido: Date | null;

  @AllowNull(true)
  @Column({ field: 'bloqueado_hasta', type: DataType.DATE })
  declare bloqueadoHasta: Date | null;

  @AllowNull(true)
  @Column({ field: 'refresh_token', type: DataType.TEXT })
  declare refreshToken: string | null;

  @CreatedAt
  @Column({ field: 'creado_en', type: DataType.DATE })
  declare createdAt: Date;

  @UpdatedAt
  @Column({ field: 'actualizado_en', type: DataType.DATE })
  declare updatedAt: Date;
}
