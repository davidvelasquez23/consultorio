// Sucursal de la sesión (Fase 4C). Mientras el usuario tenga una sola, la interfaz no muestra nada nuevo.

// La que se preselecciona en el login: la última en que entró o, si no hay, la primera.
export function sucursalPreseleccionada(sucursales) {
  if (!sucursales?.length) return null;
  return (sucursales.find((s) => s.ultima) ?? sucursales[0]).sucursalId;
}

// El selector de la barra superior solo aparece si el usuario tiene varias.
export const muestraSelectorSucursal = (usuario) => Boolean(usuario?.variasSucursales);

// Las casillas de SEG-02 solo aparecen si hay más de una sucursal activa.
export const muestraSucursalesEnUsuarios = (asignables) => (asignables?.length ?? 0) > 1;
