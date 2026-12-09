import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Inventario } from './entities/inventario.entity';
import { InventarioRepository } from './repositories/inventario.repository';
import { InventarioService } from './services/inventario.service';

@Module({
  imports: [SequelizeModule.forFeature([Inventario])],
  providers: [InventarioService, InventarioRepository],
  exports: [InventarioService, InventarioRepository],
})
export class InventarioModule {}
