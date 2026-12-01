import { MiddlewareConsumer, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@modules/compartido/database.module';
import { AutenticacionModule } from '@modules/autenticacion/autenticacion.module';
import { ProductosModule } from '@modules/productos/productos.module';
import { LoggerMiddleware } from '@middlewares/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    AutenticacionModule,
    ProductosModule,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}