import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Categoria } from './entities/categoria.entity';
import { CategoriaRepository } from './repositories/categoria.repository';
import { CategoriasService } from './services/categorias.service';
import { CategoriasController } from './controllers/categorias.controller';

@Module({
  imports: [SequelizeModule.forFeature([Categoria])],
  controllers: [CategoriasController],
  providers: [CategoriasService, CategoriaRepository],
  exports: [CategoriasService],
})
export class CategoriasModule {}
