import { api, descargar } from "./api.js";

// Reportes (Fase 8A): REP-01 a REP-06; (Fase 8B) REP-07 a REP-10. La sucursal va en los filtros: sin sucursalId ni todas, la API usa
// la de la sesión. "Todas" solo para quien tiene todas (la API lo vuelve a validar).

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "" && v !== false) q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const reportes = {
  opciones: () => api("/api/rep/opciones"),

  ingresos: (f) => api(`/api/rep/ingresos${consulta(f)}`),
  ingresosImpresion: (f) => api(`/api/rep/ingresos/impresion${consulta(f)}`),

  egresosOpciones: () => api("/api/rep/egresos/opciones"),
  egresos: (f) => api(`/api/rep/egresos${consulta(f)}`),
  egresosImpresion: (f) => api(`/api/rep/egresos/impresion${consulta(f)}`),

  utilidad: (f) => api(`/api/rep/utilidad${consulta(f)}`),
  utilidadImpresion: (f) => api(`/api/rep/utilidad/impresion${consulta(f)}`),

  contador: (f) => api(`/api/rep/contador${consulta(f)}`),
  contadorImpresion: (f) => api(`/api/rep/contador/impresion${consulta(f)}`),
  contadorExcel: (f) => descargar(`/api/rep/contador/excel${consulta(f)}`),

  recibos: (f) => api(`/api/rep/recibos${consulta(f)}`),
  recibosImpresion: (f) => api(`/api/rep/recibos/impresion${consulta(f)}`),

  pacientes: (texto) => api(`/api/rep/pacientes${consulta({ texto })}`),
  historial: (pacienteId, f) => api(`/api/rep/historial/${pacienteId}${consulta(f)}`),
  // POST: la impresión del historial financiero queda en la bitácora (REP-06 · IMPRIMIR).
  historialImpresion: (pacienteId, f) => api(`/api/rep/historial/${pacienteId}/impresion${consulta(f)}`, { method: "POST" }),

  existenciasOpciones: () => api("/api/rep/existencias/opciones"),
  existencias: (f) => api(`/api/rep/existencias${consulta(f)}`),
  existenciasImpresion: (f) => api(`/api/rep/existencias/impresion${consulta(f)}`),

  articulos: (texto) => api(`/api/rep/articulos${consulta({ texto })}`),
  movimientos: (f) => api(`/api/rep/movimientos${consulta(f)}`),
  movimientosImpresion: (f) => api(`/api/rep/movimientos/impresion${consulta(f)}`),

  consumo: (f) => api(`/api/rep/consumo${consulta(f)}`),
  consumoImpresion: (f) => api(`/api/rep/consumo/impresion${consulta(f)}`),

  masMovidos: (f) => api(`/api/rep/mas-movidos${consulta(f)}`),
  masMovidosImpresion: (f) => api(`/api/rep/mas-movidos/impresion${consulta(f)}`),
};
