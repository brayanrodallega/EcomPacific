import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { SequelizeModule } from '@nestjs/sequelize';
import { Config } from '@config/configuracion';
import { Usuario } from './entities/usuario.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [SequelizeModule.forFeature([Usuario]), PassportModule, JwtModule.register({ secret: Config.jwt.secret, signOptions: { expiresIn: Config.jwt.expiresIn as never } })],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [PassportModule],
})
export class AuthModule {}
