'use strict';

const ESTADOS = ['pendiente', 'confirmado', 'entregado', 'cancelado'];

const TRANSICIONES = [
  ['pendiente', 'confirmado'],
  ['pendiente', 'cancelado'],
  ['confirmado', 'entregado'],
  ['confirmado', 'cancelado'],
];

const ENUM_ESTADO_ANTERIOR = ['pendiente', 'confirmado', 'entregado', 'cancelado'];

async function tablaExiste(queryInterface, nombre) {
  const tablas = await queryInterface.showAllTables();
  return tablas
    .map((tabla) => (typeof tabla === 'string' ? tabla : tabla.tableName))
    .includes(nombre);
}

async function llavesForaneas(queryInterface, tabla, columna) {
  const referencias =
    await queryInterface.getForeignKeyReferencesForTable(tabla);
  return referencias
    .filter((referencia) => referencia.columnName === columna)
    .map((referencia) => referencia.constraintName);
}

async function agregarLlaveForanea(queryInterface, tabla, columna, nombre) {
  const existentes = await llavesForaneas(queryInterface, tabla, columna);
  if (existentes.length > 0) {
    return;
  }

  await queryInterface.addConstraint(tabla, {
    fields: [columna],
    type: 'foreign key',
    name: nombre,
    references: { table: 'estado_pedido', field: 'idEstadoPedido' },
    onUpdate: 'CASCADE',
    onDelete: 'RESTRICT',
  });
}

async function quitarLlavesForaneas(queryInterface, tabla, columna) {
  for (const nombre of await llavesForaneas(queryInterface, tabla, columna)) {
    await queryInterface.removeConstraint(tabla, nombre);
  }
}

async function convertirTextoEnLlave(queryInterface, Sequelize, opciones) {
  const { tabla, columnaTexto, columnaLlave, permiteNulo, nombreLlave } =
    opciones;
  const columnas = await queryInterface.describeTable(tabla);

  if (!columnas[columnaLlave]) {
    await queryInterface.addColumn(tabla, columnaLlave, {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  }

  if (columnas[columnaTexto]) {
    await queryInterface.sequelize.query(
      `UPDATE \`${tabla}\` t
         JOIN estado_pedido e ON e.nombre = t.\`${columnaTexto}\`
          SET t.\`${columnaLlave}\` = e.idEstadoPedido
        WHERE t.\`${columnaLlave}\` IS NULL`,
    );

    const [sinConvertir] = await queryInterface.sequelize.query(
      `SELECT COUNT(*) AS total FROM \`${tabla}\`
        WHERE \`${columnaLlave}\` IS NULL AND \`${columnaTexto}\` IS NOT NULL`,
    );

    if (Number(sinConvertir[0].total) > 0) {
      throw new Error(
        `Hay registros en ${tabla}.${columnaTexto} con estados que no existen en estado_pedido`,
      );
    }
  }

  if (!permiteNulo) {
    await queryInterface.changeColumn(tabla, columnaLlave, {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
  }

  await agregarLlaveForanea(queryInterface, tabla, columnaLlave, nombreLlave);

  if (columnas[columnaTexto]) {
    await queryInterface.removeColumn(tabla, columnaTexto);
  }
}

async function convertirLlaveEnTexto(queryInterface, Sequelize, opciones) {
  const { tabla, columnaTexto, columnaLlave, tipoTexto, permiteNulo } =
    opciones;
  const columnas = await queryInterface.describeTable(tabla);

  if (!columnas[columnaTexto]) {
    await queryInterface.addColumn(tabla, columnaTexto, {
      type: tipoTexto,
      allowNull: true,
    });
  }

  if (columnas[columnaLlave]) {
    await queryInterface.sequelize.query(
      `UPDATE \`${tabla}\` t
         JOIN estado_pedido e ON e.idEstadoPedido = t.\`${columnaLlave}\`
          SET t.\`${columnaTexto}\` = e.nombre`,
    );

    await quitarLlavesForaneas(queryInterface, tabla, columnaLlave);
    await queryInterface.removeColumn(tabla, columnaLlave);
  }

  if (!permiteNulo) {
    await queryInterface.changeColumn(tabla, columnaTexto, {
      type: tipoTexto,
      allowNull: false,
    });
  }
}

module.exports = {
  async up(queryInterface, Sequelize) {
    if (!(await tablaExiste(queryInterface, 'estado_pedido'))) {
      await queryInterface.createTable('estado_pedido', {
        idEstadoPedido: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        nombre: {
          allowNull: false,
          unique: true,
          type: Sequelize.STRING(50),
        },
      });
    }

    for (const nombre of ESTADOS) {
      await queryInterface.sequelize.query(
        `INSERT INTO estado_pedido (nombre)
         SELECT :nombre FROM DUAL
          WHERE NOT EXISTS (SELECT 1 FROM estado_pedido WHERE nombre = :nombre)`,
        { replacements: { nombre } },
      );
    }

    if (!(await tablaExiste(queryInterface, 'transicion_estado_pedido'))) {
      await queryInterface.createTable('transicion_estado_pedido', {
        idTransicion: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        idEstadoOrigen: {
          allowNull: false,
          type: Sequelize.INTEGER,
          references: { model: 'estado_pedido', key: 'idEstadoPedido' },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT',
        },
        idEstadoDestino: {
          allowNull: false,
          type: Sequelize.INTEGER,
          references: { model: 'estado_pedido', key: 'idEstadoPedido' },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT',
        },
      });

      await queryInterface.addIndex(
        'transicion_estado_pedido',
        ['idEstadoOrigen', 'idEstadoDestino'],
        { name: 'uq_transicion_estado_pedido', unique: true },
      );
    }

    for (const [origen, destino] of TRANSICIONES) {
      await queryInterface.sequelize.query(
        `INSERT INTO transicion_estado_pedido (idEstadoOrigen, idEstadoDestino)
         SELECT o.idEstadoPedido, d.idEstadoPedido
           FROM estado_pedido o
           JOIN estado_pedido d ON d.nombre = :destino
          WHERE o.nombre = :origen
            AND NOT EXISTS (
              SELECT 1 FROM transicion_estado_pedido t
               WHERE t.idEstadoOrigen = o.idEstadoPedido
                 AND t.idEstadoDestino = d.idEstadoPedido
            )`,
        { replacements: { origen, destino } },
      );
    }

    if (await tablaExiste(queryInterface, 'pedido')) {
      await convertirTextoEnLlave(queryInterface, Sequelize, {
        tabla: 'pedido',
        columnaTexto: 'estado',
        columnaLlave: 'idEstadoPedido',
        permiteNulo: false,
        nombreLlave: 'fk_pedido_estado_pedido',
      });
    }

    if (await tablaExiste(queryInterface, 'historial_estado_pedido')) {
      await convertirTextoEnLlave(queryInterface, Sequelize, {
        tabla: 'historial_estado_pedido',
        columnaTexto: 'estadoAnterior',
        columnaLlave: 'idEstadoAnterior',
        permiteNulo: true,
        nombreLlave: 'fk_historial_estado_anterior',
      });

      await convertirTextoEnLlave(queryInterface, Sequelize, {
        tabla: 'historial_estado_pedido',
        columnaTexto: 'estadoNuevo',
        columnaLlave: 'idEstadoNuevo',
        permiteNulo: false,
        nombreLlave: 'fk_historial_estado_nuevo',
      });
    }
  },

  async down(queryInterface, Sequelize) {
    if (await tablaExiste(queryInterface, 'historial_estado_pedido')) {
      await convertirLlaveEnTexto(queryInterface, Sequelize, {
        tabla: 'historial_estado_pedido',
        columnaTexto: 'estadoNuevo',
        columnaLlave: 'idEstadoNuevo',
        tipoTexto: Sequelize.STRING(20),
        permiteNulo: false,
      });

      await convertirLlaveEnTexto(queryInterface, Sequelize, {
        tabla: 'historial_estado_pedido',
        columnaTexto: 'estadoAnterior',
        columnaLlave: 'idEstadoAnterior',
        tipoTexto: Sequelize.STRING(20),
        permiteNulo: true,
      });
    }

    if (await tablaExiste(queryInterface, 'pedido')) {
      await convertirLlaveEnTexto(queryInterface, Sequelize, {
        tabla: 'pedido',
        columnaTexto: 'estado',
        columnaLlave: 'idEstadoPedido',
        tipoTexto: Sequelize.ENUM(...ENUM_ESTADO_ANTERIOR),
        permiteNulo: false,
      });
    }

    if (await tablaExiste(queryInterface, 'transicion_estado_pedido')) {
      await queryInterface.dropTable('transicion_estado_pedido');
    }

    if (await tablaExiste(queryInterface, 'estado_pedido')) {
      await queryInterface.dropTable('estado_pedido');
    }
  },
};
