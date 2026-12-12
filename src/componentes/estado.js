// Filtro de estado de los registros activables (Fase 9D): Activos por omisión.
// Valores como los recibe la API en ?activo=: "true", "false" o "" (todos, sin el parámetro).

export const ESTADO_POR_OMISION = "true";

export const OPCIONES_ESTADO = [
  { valor: "true", texto: "Activos" },
  { valor: "false", texto: "Inactivos" },
  { valor: "", texto: "Todos" },
];

// Para filtrar en el navegador una lista que la API devuelve completa.
export function cumpleEstado(activo, filtro) {
  if (filtro === "true") return activo === true;
  if (filtro === "false") return activo === false;
  return true;
}
