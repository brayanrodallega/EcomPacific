'use strict';

const { createHash } = require('node:crypto');
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function main() {
  const [expectedDb, ownerEmail, displayName] = process.argv.slice(2);
  const email = ownerEmail?.trim().toLowerCase();
  const name = displayName?.trim();
  if (!expectedDb || expectedDb !== process.env.DB_NAME || !process.env.DB_HOST ||
      !process.env.DB_USER || !process.env.DB_PASSWORD || !email ||
      email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      ['admin@ecompacific.com', 'vendedor.prueba@ecompacific.com'].includes(email) ||
      !name || name.length > 100 || process.stdin.isTTY) {
    throw new Error('Confirma DB_NAME, indica correo y nombre no demo y proporciona la clave por stdin.');
  }
  const port = Number(process.env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DB_PORT no es válido.');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > 74) throw new Error('La contraseña debe tener entre 16 y 72 bytes.');
    chunks.push(chunk);
  }
  const key = Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
  if (Buffer.byteLength(key) < 16 || Buffer.byteLength(key) > 72 || /[\r\n\0]/.test(key)) {
    throw new Error('La contraseña debe ser de una línea, de 16 a 72 bytes.');
  }
  const rounds = Number(process.env.BCRYPT_ROUNDS || 12);
  if (!Number.isInteger(rounds) || rounds < 10 || rounds > 14) throw new Error('BCRYPT_ROUNDS debe ser un entero entre 10 y 14.');
  const hash = await bcrypt.hash(key, rounds);
  const ca = process.env.DB_SSL_CA_BASE64;
  const db = await mysql.createConnection({
    host: process.env.DB_HOST, port, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: expectedDb,
    ...(ca ? { ssl: { ca: Buffer.from(ca, 'base64'), rejectUnauthorized: true, minVersion: 'TLSv1.2' } } : {}),
  });
  const lock = 'eco:initial-admin:' + createHash('sha256').update(expectedDb).digest('hex').slice(0, 40);
  let acquired = false;
  try {
    const [[selection]] = await db.execute('SELECT DATABASE() AS selectedDb');
    if (selection.selectedDb !== expectedDb) throw new Error('La base conectada no es la confirmada.');
    const [[state]] = await db.execute('SELECT GET_LOCK(?, 10) AS ok', [lock]);
    acquired = Number(state.ok) === 1;
    if (!acquired) throw new Error('No se pudo bloquear el alta inicial; inténtalo más tarde.');
    const [existing] = await db.execute("SELECT id FROM usuarios WHERE rol = 'ADMIN' OR email = ? LIMIT 1", [email]);
    if (existing.length) throw new Error('Ya existe un administrador o el correo ya está registrado; no se modificó nada.');
    await db.execute("INSERT INTO usuarios (email, password, nombre, rol, activo, intentos_login, creado_en, actualizado_en) VALUES (?, ?, ?, 'ADMIN', 1, 0, UTC_TIMESTAMP(), UTC_TIMESTAMP())", [email, hash, name]);
    console.log('Administrador inicial creado. Comprueba el acceso sin registrar credenciales ni tokens.');
  } finally {
    try { if (acquired) await db.execute('SELECT RELEASE_LOCK(?)', [lock]); }
    finally { await db.end(); }
  }
}
main().catch((error) => {
  // Los errores de MySQL pueden incluir datos de consulta; no volcarlos.
  console.error(error.code ? `El alta no pudo confirmarse (${error.code}). Revisa el acceso y el esquema.` : error.message);
  process.exitCode = 1;
});
