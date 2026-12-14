'use strict';

const TABLAS = ['pedido', 'detalle_pedido', 'historial_estado_pedido'];

async function nombresDeTablas(queryInterface) {
  const tablas = await queryInterface.showAllTables();
  return tablas.map((tabla) =>
    typeof tabla === 'string' ? tabla : tabla.tableName,
  );
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const existentes = await nombresDeTablas(queryInterface);
    const falta = (tabla) => !existentes.includes(tabla);

    if (falta('pedido')) {
      await queryInterface.createTable('pedido', {
        idPedido: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        codigoSolicitud: {
          allowNull: false,
          type: Sequelize.UUID,
          unique: true,
        },
        nombreComprador: {
          allowNull: false,
          type: Sequelize.STRING(150),
        },
        telefonoComprador: {
          allowNull: false,
          type: Sequelize.STRING(30),
        },
        total: {
          allowNull: false,
          type: Sequelize.DECIMAL(12, 2),
        },
        estado: {
          allowNull: false,
          type: Sequelize.ENUM(
            'pendiente',
            'confirmado',
            'entregado',
            'cancelado',
          ),
          defaultValue: 'pendiente',
        },
        fechaPedido: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
        fechaActualizacion: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
      });

      await queryInterface.addIndex('pedido', ['fechaPedido'], {
        name: 'idx_pedido_fecha',
      });
    }

    if (falta('detalle_pedido')) {
      await queryInterface.createTable('detalle_pedido', {
        idDetalle: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        idPedido: {
          allowNull: false,
          type: Sequelize.INTEGER,
          references: { model: 'pedido', key: 'idPedido' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        idProducto: {
          allowNull: false,
          type: Sequelize.INTEGER,
          references: { model: 'producto', key: 'idProducto' },
          onUpdate: 'CASCADE',
        },
        nombreProducto: {
          allowNull: false,
          type: Sequelize.STRING(150),
        },
        precioUnitario: {
          allowNull: false,
          type: Sequelize.DECIMAL(10, 2),
        },
        cantidad: {
          allowNull: false,
          type: Sequelize.INTEGER,
        },
        subtotal: {
          allowNull: false,
          type: Sequelize.DECIMAL(12, 2),
        },
      });
    }

    if (falta('historial_estado_pedido')) {
      await queryInterface.createTable('historial_estado_pedido', {
        idHistorial: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        idPedido: {
          allowNull: false,
          type: Sequelize.INTEGER,
          references: { model: 'pedido', key: 'idPedido' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        estadoAnterior: {
          allowNull: true,
          type: Sequelize.STRING(20),
        },
        estadoNuevo: {
          allowNull: false,
          type: Sequelize.STRING(20),
        },
        idUsuario: {
          allowNull: true,
          type: Sequelize.INTEGER,
          references: { model: 'usuarios', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL',
        },
        fechaCambio: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
      });
    }
  },

  async down(queryInterface) {
    const existentes = await nombresDeTablas(queryInterface);

    for (const tabla of [...TABLAS].reverse()) {
      if (existentes.includes(tabla)) {
        await queryInterface.dropTable(tabla);
      }
    }
  },
};
