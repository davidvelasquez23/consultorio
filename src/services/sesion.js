// Sesión en sessionStorage (no localStorage): se pierde al cerrar la pestaña y el navegador
// la copia a las pestañas que la aplicación abre (impresiones).

const CLAVE = "consultorio.sesion";

export function obtenerSesion() {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE)) ?? null;
  } catch {
    return null;
  }
}

export function guardarSesion({ token, expiraEn, usuario }) {
  sessionStorage.setItem(CLAVE, JSON.stringify({ token, expiraEn, usuario }));
}

export function actualizarUsuario(usuario) {
  const sesion = obtenerSesion();
  if (sesion) guardarSesion({ ...sesion, usuario });
}

export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE);
}
