'use strict';

const TABLA = 'detalle_pedido';
const COLUMNA = 'idProducto';
const TABLA_REFERENCIADA = 'producto';
const COLUMNA_REFERENCIADA = 'idProducto';
const NOMBRE_LLAVE = 'fk_detalle_pedido_producto';

async function llavesHaciaProducto(queryInterface, transaccion) {
  const [filas] = await queryInterface.sequelize.query(
    `SELECT kcu.CONSTRAINT_NAME AS nombre
       FROM information_schema.KEY_COLUMN_USAGE kcu
      WHERE kcu.TABLE_SCHEMA = DATABASE()
        AND kcu.TABLE_NAME = :tabla
        AND kcu.COLUMN_NAME = :columna
        AND kcu.REFERENCED_TABLE_NAME = :referenciada`,
    {
      replacements: {
        tabla: TABLA,
        columna: COLUMNA,
        referenciada: TABLA_REFERENCIADA,
      },
      transaction: transaccion,
    },
  );
  return filas.map((fila) => fila.nombre);
}

async function reemplazarLlave(queryInterface, Sequelize, alActualizar) {
  const tablas = (await queryInterface.showAllTables()).map((tabla) =>
    typeof tabla === 'string' ? tabla : tabla.tableName,
  );
  if (!tablas.includes(TABLA)) {
    return;
  }

  await queryInterface.sequelize.transaction(async (transaccion) => {
    for (const nombre of await llavesHaciaProducto(
      queryInterface,
      transaccion,
    )) {
      await queryInterface.removeConstraint(TABLA, nombre, {
        transaction: transaccion,
      });
    }

    await queryInterface.addConstraint(TABLA, {
      fields: [COLUMNA],
      type: 'foreign key',
      name: NOMBRE_LLAVE,
      references: { table: TABLA_REFERENCIADA, field: COLUMNA_REFERENCIADA },
      onUpdate: alActualizar,
      onDelete: 'RESTRICT',
      transaction: transaccion,
    });
  });
}

module.exports = {
  async up(queryInterface, Sequelize) {
    await reemplazarLlave(queryInterface, Sequelize, 'RESTRICT');
  },

  async down(queryInterface, Sequelize) {
    await reemplazarLlave(queryInterface, Sequelize, 'CASCADE');
  },
};
