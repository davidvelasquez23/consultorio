// Cliente único de la API: agrega el token, interpreta la respuesta uniforme
// { success, data, message, errors } y maneja 401, 409 y 423.
import { cerrarSesion, obtenerSesion } from "./sesion.js";

const API_URL = import.meta.env.VITE_API_URL;

export class ErrorApi extends Error {
  constructor(status, { message, data, errors } = {}) {
    super(message || "Ocurrió un error inesperado. Intente de nuevo.");
    this.name = "ErrorApi";
    this.status = status;
    this.codigo = data?.codigo ?? null;
    this.errores = errors ?? [];
    // 409: la operación se puede repetir confirmando esta acción (por ejemplo SIN_STOCK)
    this.confirmacion = status === 409 ? (data?.confirmacion ?? null) : null;
  }

  get esConfirmacion() {
    return this.status === 409 && this.confirmacion !== null;
  }

  get esBloqueo() {
    return this.status === 423;
  }
}

let alExpirarSesion = () => {};

// La aplicación registra aquí qué hacer cuando la sesión deja de ser válida (ir al login).
export function alSesionInvalida(funcion) {
  alExpirarSesion = funcion;
}

export async function api(ruta, { method = "GET", body, anonimo = false, signal } = {}) {
  const headers = { Accept: "application/json" };
  // FormData (archivos): el navegador pone el Content-Type multipart con su boundary.
  const esFormulario = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !esFormulario) headers["Content-Type"] = "application/json";
  const token = obtenerSesion()?.token;
  if (token && !anonimo) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body === undefined ? undefined : esFormulario ? body : JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    throw new ErrorApi(0, { message: "No se pudo conectar con el servidor. Revise su conexión." });
  }

  const json = await respuesta.json().catch(() => null);

  if (respuesta.status === 401 && !anonimo) {
    cerrarSesion();
    alExpirarSesion();
  }

  if (!respuesta.ok || !json?.success) throw new ErrorApi(respuesta.status, json ?? {});
  return json.data;
}

// Archivo (adjuntos clínicos): GET con el token; devuelve un Blob. Un error llega en la respuesta uniforme.
export async function descargar(ruta) {
  const token = obtenerSesion()?.token;
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ErrorApi(0, { message: "No se pudo conectar con el servidor. Revise su conexión." });
  }
  if (respuesta.status === 401) {
    cerrarSesion();
    alExpirarSesion();
  }
  if (!respuesta.ok) throw new ErrorApi(respuesta.status, (await respuesta.json().catch(() => null)) ?? {});
  return respuesta.blob();
}
