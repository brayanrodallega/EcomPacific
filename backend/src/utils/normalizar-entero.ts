/**
 * Convierte a número solo las cadenas que representan un valor numérico.
 * Las cadenas vacías, las que solo tienen espacios y los valores que no son
 * texto ni número (booleanos, objetos, arreglos, null) se dejan intactos para
 * que la validación los rechace en lugar de convertirlos a 0 o 1.
 */
export function normalizarEntero(valor: unknown): unknown {
  if (typeof valor !== 'string') {
    return valor;
  }

  const texto = valor.trim();
  if (texto === '' || !Number.isFinite(Number(texto))) {
    return valor;
  }

  return Number(texto);
}
