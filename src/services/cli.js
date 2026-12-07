import { api, descargar } from "./api.js";

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

// ---------- Paciente del expediente ----------
// Solo lectura, con VER en PAC-01 o en cualquier pantalla CLI. Crear y editar siguen en PAC-01.
export const pacientesExpediente = {
  buscar: (texto) => api(`/api/cli/pacientes${consulta({ texto })}`),
  obtener: (id) => api(`/api/cli/pacientes/${id}`),
};

// ---------- CLI-01 Antecedentes ----------
export const antecedentes = {
  listar: (pacienteId) => api(`/api/cli/antecedentes${consulta({ pacienteId })}`),
  crear: (datos) => api("/api/cli/antecedentes", { method: "POST", body: datos }),
  editar: (id, datos) => api(`/api/cli/antecedentes/${id}`, { method: "PUT", body: datos }),
};

// ---------- CLI-02 Atenciones ----------
// Las impresiones son POST: quedan en la bitácora.
export const atenciones = {
  opciones: () => api("/api/cli/atenciones/opciones"),
  listar: (pacienteId) => api(`/api/cli/atenciones${consulta({ pacienteId })}`),
  obtener: (id) => api(`/api/cli/atenciones/${id}`),
  crear: (datos) => api("/api/cli/atenciones", { method: "POST", body: datos }),
  editar: (id, datos) => api(`/api/cli/atenciones/${id}`, { method: "PUT", body: datos }),
  imprimir: (id) => api(`/api/cli/atenciones/${id}/impresion`, { method: "POST" }),
};

// ---------- CLI-03 Recetas ----------
export const recetas = {
  listar: (filtros) => api(`/api/cli/recetas${consulta(filtros)}`),
  obtener: (id) => api(`/api/cli/recetas/${id}`),
  articulos: (texto) => api(`/api/cli/recetas/articulos${consulta({ texto })}`),
  crear: (datos) => api("/api/cli/recetas", { method: "POST", body: datos }),
  anular: (id, motivo) => api(`/api/cli/recetas/${id}/anular`, { method: "POST", body: { motivo } }),
  imprimir: (id) => api(`/api/cli/recetas/${id}/impresion`, { method: "POST" }),
};

// ---------- CLI-04 Adjuntos ----------
// El archivo nunca es público: se descarga por la API, con el token.
export const adjuntos = {
  listar: (pacienteId) => api(`/api/cli/adjuntos${consulta({ pacienteId })}`),
  subir: ({ pacienteId, atencionId, descripcion, archivo }) => {
    const datos = new FormData();
    datos.set("pacienteId", pacienteId);
    if (atencionId) datos.set("atencionId", atencionId);
    if (descripcion?.trim()) datos.set("descripcion", descripcion.trim());
    datos.set("archivo", archivo);
    return api("/api/cli/adjuntos", { method: "POST", body: datos });
  },
  anular: (id, motivo) => api(`/api/cli/adjuntos/${id}/anular`, { method: "POST", body: { motivo } }),
  archivo: (id) => descargar(`/api/cli/adjuntos/${id}/archivo`),
  // Para verlo en el navegador (queda en la bitácora como VER).
  ver: (id) => descargar(`/api/cli/adjuntos/${id}/ver`),
};

// ---------- CLI-05 Historial ----------
export const historial = {
  listar: (filtros) => api(`/api/cli/historial${consulta(filtros)}`),
  imprimir: (filtros) => api(`/api/cli/historial/impresion${consulta(filtros)}`, { method: "POST" }),
  // CLI-05 · ELIMINAR: borrado real del historial clínico. { pacienteId, motivo, nombreConfirmacion }
  eliminar: (datos) => api("/api/cli/historial/eliminar", { method: "POST", body: datos }),
};
