require('dotenv').config();

const mysqlTls = process.env.DB_SSL_CA_BASE64
  ? {
      ssl: {
        ca: Buffer.from(process.env.DB_SSL_CA_BASE64, 'base64').toString('utf8'),
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2',
      },
    }
  : undefined;

module.exports = {
  development: {
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecompacific',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    dialectOptions: mysqlTls,
    timezone: '+00:00',
  },
  test: {
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME_TEST || 'ecompacific_test',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    dialectOptions: mysqlTls,
    timezone: '+00:00',
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    dialectOptions: mysqlTls,
    timezone: '+00:00',
  },
};