import { Inject, Injectable } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Categoria } from '../entities/categoria.entity';

@Injectable()
export class CategoriaRepository {
  constructor(
    @Inject(getModelToken(Categoria))
    private readonly modeloCategoria: typeof Categoria,
  ) {}

  async obtenerTodas(): Promise<Categoria[]> {
    return this.modeloCategoria.findAll({
      attributes: ['id', 'nombre'],
      order: [
        ['nombre', 'ASC'],
        ['id', 'ASC'],
      ],
    });
  }

  async existe(idCategoria: number): Promise<boolean> {
    const total = await this.modeloCategoria.count({
      where: { id: idCategoria },
    });
    return total > 0;
  }
}
