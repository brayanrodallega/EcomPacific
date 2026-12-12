import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ProductosModule } from '@modules/productos/productos.module';
import { InventarioModule } from '@modules/inventario/inventario.module';
import { Pedido } from './entities/pedido.entity';
import { DetallePedido } from './entities/detalle-pedido.entity';
import { HistorialEstadoPedido } from './entities/historial-estado-pedido.entity';
import { PedidoRepository } from './repositories/pedido.repository';
import { PedidosService } from './services/pedidos.service';
import { PedidosController } from './controllers/pedidos.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Pedido,
      DetallePedido,
      HistorialEstadoPedido,
    ]),
    ProductosModule,
    InventarioModule,
  ],
  controllers: [PedidosController],
  providers: [PedidosService, PedidoRepository],
  exports: [PedidosService, PedidoRepository],
})
export class PedidosModule {}
