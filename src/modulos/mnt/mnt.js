// Reglas puras de los mantenimientos (se prueban en mnt.test.js). La base vuelve a validar todo.

// "1,234.5" o " 85.50 " → 85.5; texto vacío o no numérico → null. Acepta coma de miles.
export function aNumero(texto) {
  const t = String(texto ?? "").trim().replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

const decimales = (n) => (String(n).split(".")[1] ?? "").length;

// Lempiras con dos decimales: 1234.5 → "L 1,234.50".
export const dinero = (n) =>
  `L ${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Porcentaje del impuesto: 15 → "15 %", 15.5 → "15.5 %".
export const porcentaje = (n) => `${Number(n ?? 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} %`;

// Precio sin ISV: mayor que 0 y con dos decimales como máximo.
export function errorDePrecio(texto) {
  const n = aNumero(texto);
  if (n === null) return "Escriba un precio, por ejemplo 250.00.";
  if (n <= 0) return "El precio sin ISV debe ser mayor que 0.";
  if (decimales(n) > 2) return "Use dos decimales como máximo.";
  return null;
}

// Costo promedio: 0 o más (0 para muestras médicas).
export function errorDeCosto(texto) {
  return aNumero(texto) === null ? "Escriba el costo (0 para muestras médicas)." : null;
}

// Porcentaje de un ISV: más de 0 y hasta 100, dos decimales como máximo. El exento siempre es 0.
export function errorDePorcentaje(texto, esExento) {
  const n = aNumero(texto);
  if (esExento) return n === 0 ? null : "El impuesto exento siempre es 0 %.";
  if (n === null || n <= 0 || n > 100) return "Debe ser mayor que 0 y hasta 100.";
  if (decimales(n) > 2) return "Use dos decimales como máximo.";
  return null;
}

// Existencia mínima: entero de 0 o más; sin control de inventario, siempre 0.
export function errorDeMinima(texto, controlaInventario) {
  const t = String(texto ?? "").trim();
  if (!/^\d+$/.test(t)) return "Debe ser un número entero de 0 o más.";
  if (!controlaInventario && Number(t) > 0) return "Solo aplica a los artículos que controlan inventario.";
  return null;
}

// RTN opcional: vacío o 14 dígitos. Quita guiones y espacios al escribir.
export const limpiarRtn = (texto) => String(texto ?? "").replace(/\D/g, "").slice(0, 14);
export const errorDeRtn = (rtn) => (rtn === "" || /^\d{14}$/.test(rtn) ? null : "El RTN lleva 14 dígitos, sin guiones.");

// Nombre como se imprime: "Dra." + "Ana López" → "Dra. Ana López".
export const nombreMedico = (titulo, nombre) => [titulo?.trim(), nombre?.trim()].filter(Boolean).join(" ");

// Texto vacío → null (los opcionales viajan como null).
export const opcional = (texto) => {
  const t = String(texto ?? "").trim();
  return t === "" ? null : t;
};

