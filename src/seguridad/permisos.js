// Reglas puras de seguridad en el frontend (se prueban en permisos.test.js).
// La API vuelve a validar todo: esto solo decide qué se muestra.

export const RUTA_CAMBIO_CONTRASENA = "/seg/SEG-05";

// Orden en que se muestran las acciones (igual que en la base).
export const ORDEN_ACCIONES = ["VER", "CREAR", "EDITAR", "ANULAR", "IMPRIMIR", "RECIBO", "SIN_STOCK", "ELIMINAR"];

export const NOMBRE_ACCION = {
  VER: "Ver",
  CREAR: "Crear",
  EDITAR: "Editar",
  ANULAR: "Anular",
  IMPRIMIR: "Imprimir",
  RECIBO: "Recibo",
  SIN_STOCK: "Sin stock",
  ELIMINAR: "Eliminar",
};

// Menú de la API: [{ codigo, nombre, pantallas: [{ codigo, nombre, ruta, acciones }] }]
export function puede(menu, pantalla, accion = "VER") {
  return (menu ?? []).some((m) =>
    m.pantallas.some((p) => p.codigo === pantalla && p.acciones.includes(accion))
  );
}

// A dónde debe ir el usuario: si debe cambiar la contraseña, solo a SEG-05.
export function redireccionObligatoria(usuario, ruta) {
  if (usuario?.debeCambiarContrasena && ruta !== RUTA_CAMBIO_CONTRASENA) return RUTA_CAMBIO_CONTRASENA;
  return null;
}

// ---------- Matriz de SEG-04 ----------
// Los permisos de un rol se manejan como un Set de claves "PANTALLA|ACCION".

export const clave = (pantalla, accion) => `${pantalla}|${accion}`;

export function conjuntoDePermisos(permisos) {
  return new Set(permisos.map((p) => clave(p.pantalla, p.accion)));
}

export function listaDePermisos(conjunto) {
  return [...conjunto].sort().map((c) => {
    const [pantalla, accion] = c.split("|");
    return { pantalla, accion };
  });
}

// Marcar o desmarcar una acción. Sin VER la pantalla no aparece en el menú, así que:
// - marcar cualquier otra acción marca también VER (si la pantalla la tiene);
// - quitar VER quita las demás acciones de esa pantalla.
export function alternarPermiso(conjunto, pantalla, accion, aplicables) {
  const nuevo = new Set(conjunto);
  const k = clave(pantalla, accion);
  if (nuevo.has(k)) {
    nuevo.delete(k);
    if (accion === "VER") aplicables.forEach((a) => nuevo.delete(clave(pantalla, a)));
  } else {
    nuevo.add(k);
    if (accion !== "VER" && aplicables.includes("VER")) nuevo.add(clave(pantalla, "VER"));
  }
  return nuevo;
}

export function mismosPermisos(a, b) {
  return a.size === b.size && [...a].every((k) => b.has(k));
}

// Agrupa las pantallas de la matriz por módulo, en el orden en que llegan.
export function agruparPorModulo(pantallas) {
  const grupos = [];
  for (const p of pantallas) {
    let g = grupos.find((x) => x.codigo === p.moduloCodigo);
    if (!g) grupos.push((g = { codigo: p.moduloCodigo, nombre: p.moduloNombre, pantallas: [] }));
    g.pantallas.push(p);
  }
  return grupos;
}

// ---------- Política de contraseñas (la misma que valida la API) ----------

export function reglasContrasena(nueva, actual = "") {
  return [
    { texto: "8 caracteres o más", cumple: nueva.length >= 8 },
    { texto: "Una letra mayúscula", cumple: /\p{Lu}/u.test(nueva) },
    { texto: "Una letra minúscula", cumple: /\p{Ll}/u.test(nueva) },
    { texto: "Un número", cumple: /\p{Nd}/u.test(nueva) },
    { texto: "Distinta de la actual", cumple: nueva.length > 0 && nueva !== actual },
  ];
}
