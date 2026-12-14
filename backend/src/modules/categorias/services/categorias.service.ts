import { Injectable } from '@nestjs/common';
import { CategoriaRepository } from '../repositories/categoria.repository';

export interface CategoriaResumen {
  id: number;
  nombre: string;
}

@Injectable()
export class CategoriasService {
  constructor(private readonly repositorioCategoria: CategoriaRepository) {}

  async obtenerTodas(): Promise<CategoriaResumen[]> {
    const categorias = await this.repositorioCategoria.obtenerTodas();
    return categorias.map(({ id, nombre }) => ({ id, nombre }));
  }

  async existe(idCategoria: number): Promise<boolean> {
    return this.repositorioCategoria.existe(idCategoria);
  }
}
