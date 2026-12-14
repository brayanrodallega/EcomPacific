'use strict';

const bcrypt = require('bcrypt');

const USUARIOS_DEMO = [
  {
    email: 'admin@ecompacific.com',
    nombre: 'Administrador',
    rol: 'ADMIN',
    password: 'Admin123!',
  },
  {
    email: 'vendedor.prueba@ecompacific.com',
    nombre: 'Vendedor Prueba',
    rol: 'VENDEDOR',
    password: 'Vendedor123!',
  },
];

module.exports = {
  async up(queryInterface) {
    const ahora = new Date();

    for (const usuario of USUARIOS_DEMO) {
      const [existentes] = await queryInterface.sequelize.query(
        'SELECT id FROM usuarios WHERE email = ? LIMIT 1',
        { replacements: [usuario.email] },
      );

      if (existentes.length > 0) {
        continue;
      }

      const password = await bcrypt.hash(usuario.password, 10);

      await queryInterface.bulkInsert('usuarios', [
        {
          email: usuario.email,
          password,
          nombre: usuario.nombre,
          rol: usuario.rol,
          activo: true,
          intentos_login: 0,
          ultimo_login_fallido: null,
          bloqueado_hasta: null,
          refresh_token: null,
          creado_en: ahora,
          actualizado_en: ahora,
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('usuarios', {
      email: ['vendedor.prueba@ecompacific.com'],
    });
  },
};
