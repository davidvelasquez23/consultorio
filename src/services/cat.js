import { api } from "./api.js";

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

// Catálogos con la misma forma: listar (con tope), crear, editar y activar o desactivar.
function catalogo(ruta) {
  return {
    listar: (filtros) => api(`${ruta}${consulta(filtros)}`),
    crear: (datos) => api(ruta, { method: "POST", body: datos }),
    editar: (id, datos) => api(`${ruta}/${id}`, { method: "PUT", body: datos }),
    cambiarEstado: (id, activo) => api(`${ruta}/${id}/estado`, { method: "PUT", body: { activo } }),
  };
}

// ---------- MNT-01 Médicos ----------
export const medicos = {
  ...catalogo("/api/cat/medicos"),
  obtener: (id) => api(`/api/cat/medicos/${id}`),
  subirImagen(id, tipo, archivo) {
    const formulario = new FormData();
    formulario.append("archivo", archivo);
    return api(`/api/cat/medicos/${id}/imagenes/${tipo}`, { method: "PUT", body: formulario });
  },
  quitarImagen: (id, tipo) => api(`/api/cat/medicos/${id}/imagenes/${tipo}`, { method: "DELETE" }),
};

// ---------- MNT-02 a MNT-08 ----------
export const servicios = { ...catalogo("/api/cat/servicios"), opciones: () => api("/api/cat/servicios/opciones") };
export const articulos = { ...catalogo("/api/cat/articulos"), opciones: () => api("/api/cat/articulos/opciones") };
export const categoriasArticulo = catalogo("/api/cat/categorias-articulo");
export const impuestos = {
  listar: () => api("/api/cat/impuestos"),
  editar: (id, datos) => api(`/api/cat/impuestos/${id}`, { method: "PUT", body: datos }),
};
export const formasPago = catalogo("/api/cat/formas-pago");
export const categoriasGasto = catalogo("/api/cat/categorias-gasto");
export const proveedores = catalogo("/api/cat/proveedores");
