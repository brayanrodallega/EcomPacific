import { Inject, Injectable } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Usuario } from '../entities/usuario.entity';

@Injectable()
export class UsuarioRepository {
  constructor(
    @Inject(getModelToken(Usuario))
    private readonly modeloUsuario: typeof Usuario,
  ) {}

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.modeloUsuario.findOne({ where: { email } });
  }

  async buscarPorId(id: number): Promise<Usuario | null> {
    return this.modeloUsuario.findByPk(id);
  }

  async buscarActivoPorId(id: number): Promise<Usuario | null> {
    return this.modeloUsuario.findOne({ where: { id, activo: true } });
  }

  async crear(datos: Partial<Usuario>): Promise<Usuario> {
    return this.modeloUsuario.create(datos as never);
  }

  async actualizar(id: number, datos: Partial<Usuario>): Promise<void> {
    await this.modeloUsuario.update(datos, { where: { id } });
  }

  async actualizarRefreshToken(
    id: number,
    refreshToken: string | null,
  ): Promise<void> {
    await this.modeloUsuario.update({ refreshToken }, { where: { id } });
  }

  async registrarIntentoFallido(
    id: number,
    datos: {
      intentosLogin: number;
      ultimoLoginFallido: Date;
      bloqueadoHasta: Date | null;
    },
  ): Promise<void> {
    await this.modeloUsuario.update(datos, { where: { id } });
  }

  async reiniciarIntentos(id: number): Promise<void> {
    await this.modeloUsuario.update(
      {
        intentosLogin: 0,
        ultimoLoginFallido: null,
        bloqueadoHasta: null,
      },
      { where: { id } },
    );
  }
}
