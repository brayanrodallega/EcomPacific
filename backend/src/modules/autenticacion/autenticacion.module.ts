import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { SequelizeModule } from '@nestjs/sequelize';
import { Config } from '@config/configuracion';
import { AutenticacionController } from './controllers/autenticacion.controller';
import { AutenticacionService } from './services/autenticacion.service';
import { UsuarioRepository } from './repositories/usuario.repository';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Usuario } from './entities/usuario.entity';

@Module({
  imports: [
    SequelizeModule.forFeature([Usuario]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: Config.jwt.secret,
      signOptions: {
        // jsonwebtoken acepta cadenas tipo '15m'; el cast es solo por sus tipos.
        expiresIn: Config.jwt.expiresIn as unknown as number,
      },
    }),
  ],
  controllers: [AutenticacionController],
  providers: [
    AutenticacionService,
    UsuarioRepository,
    JwtStrategy,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [AutenticacionService, UsuarioRepository, JwtModule, PassportModule],
})
export class AutenticacionModule {}
