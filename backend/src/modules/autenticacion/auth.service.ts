import { createHash } from 'crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { Config } from '@config/configuracion';
import { Usuario } from './entities/usuario.entity';
import { LoginDto } from './dto/login.dto';

const LOCK_THRESHOLD = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(@InjectModel(Usuario) private readonly usuarios: typeof Usuario, private readonly jwt: JwtService) {}

  async login(credentials: LoginDto) {
    const email = credentials.email.trim().toLowerCase();
    const user = await this.usuarios.findOne({ where: { email } });
    if (!user || !user.activo) throw new UnauthorizedException('Correo o contraseña incorrectos');

    if (user.bloqueadoHasta && user.bloqueadoHasta.getTime() > Date.now()) {
      throw new UnauthorizedException('Cuenta temporalmente bloqueada. Intenta más tarde.');
    }
    if (user.bloqueadoHasta) {
      user.bloqueadoHasta = null;
      user.intentosLogin = 0;
    }

    if (!(await bcrypt.compare(credentials.password, user.password))) {
      user.intentosLogin += 1;
      if (user.intentosLogin >= LOCK_THRESHOLD) user.bloqueadoHasta = new Date(Date.now() + LOCK_DURATION_MS);
      await user.save();
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    const token = await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.rol });
    user.intentosLogin = 0;
    user.bloqueadoHasta = null;
    user.refreshToken = hashToken(token);
    await user.save();
    return { token, user: this.publicUser(user) };
  }

  async validateSession(id: number, token: string): Promise<Usuario | null> {
    const user = await this.usuarios.findByPk(id);
    if (!user || !user.activo || !user.refreshToken || user.refreshToken !== hashToken(token)) return null;
    return user;
  }

  async logout(id: number) {
    await this.usuarios.update({ refreshToken: null }, { where: { id } });
  }

  publicUser(user: Usuario) {
    return { id: user.id, email: user.email, nombre: user.nombre, rol: user.rol };
  }
}
