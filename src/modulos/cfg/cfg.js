// Reglas puras de las pantallas de configuración (se prueban en cfg.test.js).
// La base vuelve a validar todo.

export const TAMANO_MAXIMO_IMAGEN = 512 * 1024;
const TIPOS_IMAGEN = ["image/png", "image/jpeg"];

// Acepta seis dígitos hexadecimales, con o sin "#" y con espacios; devuelve "#" + mayúsculas, o null.
export function normalizarColor(texto) {
  const t = (texto ?? "").trim().replace(/^#/, "");
  return /^[0-9A-Fa-f]{6}$/.test(t) ? `#${t.toUpperCase()}` : null;
}

// Revisión previa del archivo en el navegador (la API revisa la firma real de los bytes).
export function errorDeImagen(archivo) {
  if (!archivo) return "Seleccione una imagen.";
  if (!TIPOS_IMAGEN.includes(archivo.type)) return "El archivo debe ser una imagen PNG o JPEG.";
  if (archivo.size > TAMANO_MAXIMO_IMAGEN) return "La imagen no puede pesar más de 512 KB.";
  return null;
}

// ---------- Numeración ----------

export const relleno = (numero, digitos) => String(numero).padStart(digitos, "0");

export const numeroSar = (establecimiento, puntoEmision, tipo, numero) =>
  `${establecimiento}-${puntoEmision}-${tipo}-${relleno(numero, 8)}`;

export const numeroRecibo = (prefijo, numero) => `${prefijo}${relleno(numero, 6)}`;

// Formato SAR: XXXXXX-XXXXXX-XXXXXX-XXXXXX-XXXXXX-XX hexadecimal (F3-1).
export const FORMATO_CAI = /^[0-9A-F]{6}(-[0-9A-F]{6}){4}-[0-9A-F]{2}$/;
export const caiValido = (texto) => FORMATO_CAI.test((texto ?? "").trim().toUpperCase());

// Porcentaje del rango ya usado (0 a 100).
export function porcentajeUso({ rangoInicial, rangoFinal, numeroSiguiente }) {
  const total = rangoFinal - rangoInicial + 1;
  if (total <= 0) return 0;
  const usados = Math.min(Math.max(numeroSiguiente - rangoInicial, 0), total);
  return Math.round((usados / total) * 100);
}

export const ESTADOS_CAI = {
  ACTIVO: { texto: "Activo", tipo: "exito" },
  POR_VENCER: { texto: "Por vencer", tipo: "aviso" },
  POR_AGOTARSE: { texto: "Por agotarse", tipo: "aviso" },
  VENCIDO: { texto: "Vencido", tipo: "error" },
  AGOTADO: { texto: "Agotado", tipo: "error" },
  INACTIVO: { texto: "Inactivo", tipo: "neutra" },
};

// yyyy-MM-dd → dd/MM/yyyy, sin pasar por Date (no se corre por la zona del navegador).
export function fechaCorta(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

// ---------- Parámetros ----------

// Días de AGENDA_DIAS (y de la agenda), de lunes a domingo.
export const DIAS_SEMANA = [
  { codigo: "LU", nombre: "lunes", corto: "Lun" },
  { codigo: "MA", nombre: "martes", corto: "Mar" },
  { codigo: "MI", nombre: "miércoles", corto: "Mié" },
  { codigo: "JU", nombre: "jueves", corto: "Jue" },
  { codigo: "VI", nombre: "viernes", corto: "Vie" },
  { codigo: "SA", nombre: "sábado", corto: "Sáb" },
  { codigo: "DO", nombre: "domingo", corto: "Dom" },
];

// OPCION múltiple: "LU,SA" ↔ ["LU", "SA"], siempre en el orden de las opciones.
export const valoresMultiples = (valor) => (valor ?? "").split(",").map((v) => v.trim().toUpperCase()).filter(Boolean);

export function alternarMultiple(p, valor, opcion, marcado) {
  const actuales = new Set(valoresMultiples(valor));
  if (marcado) actuales.add(opcion);
  else actuales.delete(opcion);
  return p.opciones.filter((o) => actuales.has(o)).join(",");
}

export function agruparParametros(parametros) {
  const grupos = [];
  for (const p of parametros) {
    let g = grupos.find((x) => x.nombre === p.grupo);
    if (!g) grupos.push((g = { nombre: p.grupo, parametros: [] }));
    g.parametros.push(p);
  }
  return grupos;
}

// Mensaje de error de un valor, o null si es válido (la base valida de nuevo).
export function errorDeParametro(p, valor) {
  const v = (valor ?? "").trim();
  if (p.tipo === "OPCION" && p.multiple) {
    const lista = valoresMultiples(v);
    if (lista.length === 0) return "Elija al menos uno.";
    return lista.every((o) => p.opciones.includes(o)) ? null : `Solo se admiten ${p.opciones.join(", ")}.`;
  }
  if (p.tipo === "OPCION") return p.opciones.includes(v.toUpperCase()) ? null : `Elija ${p.opciones.join(" o ")}.`;
  if (p.tipo === "ENTERO") {
    if (!/^\d+$/.test(v)) return "Debe ser un número entero.";
    const n = Number(v);
    return n < p.minimo || n > p.maximo ? `Debe estar entre ${p.minimo} y ${p.maximo}.` : null;
  }
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : "Debe ser una hora HH:MM.";
}

// Parámetros cuyo valor cambió respecto de los guardados.
export function parametrosCambiados(guardados, valores) {
  return guardados.filter((p) => valores[p.codigo] !== p.valor).map((p) => ({ codigo: p.codigo, valor: valores[p.codigo] }));
}

// ---------- CFG-06 Sucursales ----------

// Código corto: letras y números, se guarda en mayúsculas.
export const limpiarCodigoSucursal = (texto) => String(texto ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
export const errorDeCodigoSucursal = (codigo) =>
  /^[A-Z0-9]{2,10}$/.test(codigo ?? "") ? null : "El código lleva de 2 a 10 letras o números.";

export const limpiarEstablecimiento = (texto) => String(texto ?? "").replace(/\D/g, "").slice(0, 3);
export const errorDeEstablecimiento = (texto) =>
  /^\d{3}$/.test(texto ?? "") ? null : "El establecimiento SAR lleva 3 dígitos.";
