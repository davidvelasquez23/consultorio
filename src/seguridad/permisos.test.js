import { describe, expect, it } from "vitest";
import {
  agruparPorModulo,
  alternarPermiso,
  clave,
  conjuntoDePermisos,
  listaDePermisos,
  mismosPermisos,
  puede,
  redireccionObligatoria,
  reglasContrasena,
  RUTA_CAMBIO_CONTRASENA,
} from "./permisos.js";

const MENU = [
  {
    codigo: "seg",
    nombre: "Seguridad",
    pantallas: [
      { codigo: "SEG-02", nombre: "Usuarios", ruta: "/seg/SEG-02", acciones: ["VER", "CREAR"] },
      { codigo: "SEG-06", nombre: "Bitácora", ruta: "/seg/SEG-06", acciones: ["VER"] },
    ],
  },
];

describe("puede", () => {
  it("solo con la acción en el menú del rol", () => {
    expect(puede(MENU, "SEG-02", "CREAR")).toBe(true);
    expect(puede(MENU, "SEG-02", "EDITAR")).toBe(false);
    expect(puede(MENU, "SEG-06")).toBe(true);
    expect(puede(MENU, "SEG-03")).toBe(false);
    expect(puede(null, "SEG-02")).toBe(false);
  });
});

describe("redireccionObligatoria", () => {
  it("quien debe cambiar la contraseña va a SEG-05 desde cualquier ruta", () => {
    const u = { debeCambiarContrasena: true };
    expect(redireccionObligatoria(u, "/")).toBe(RUTA_CAMBIO_CONTRASENA);
    expect(redireccionObligatoria(u, "/seg/SEG-02")).toBe(RUTA_CAMBIO_CONTRASENA);
    expect(redireccionObligatoria(u, RUTA_CAMBIO_CONTRASENA)).toBeNull();
  });

  it("los demás no se redirigen", () => {
    expect(redireccionObligatoria({ debeCambiarContrasena: false }, "/seg/SEG-02")).toBeNull();
    expect(redireccionObligatoria(null, "/")).toBeNull();
  });
});

describe("matriz de permisos", () => {
  const aplicables = ["VER", "CREAR", "EDITAR"];

  it("marcar CREAR marca también VER", () => {
    const r = alternarPermiso(new Set(), "SEG-02", "CREAR", aplicables);
    expect(r).toEqual(new Set([clave("SEG-02", "CREAR"), clave("SEG-02", "VER")]));
  });

  it("quitar VER quita las demás acciones de la pantalla, no las de otras", () => {
    const inicial = conjuntoDePermisos([
      { pantalla: "SEG-02", accion: "VER" },
      { pantalla: "SEG-02", accion: "EDITAR" },
      { pantalla: "SEG-03", accion: "VER" },
    ]);
    const r = alternarPermiso(inicial, "SEG-02", "VER", aplicables);
    expect(r).toEqual(new Set([clave("SEG-03", "VER")]));
  });

  it("quitar otra acción deja VER", () => {
    const inicial = conjuntoDePermisos([
      { pantalla: "SEG-02", accion: "VER" },
      { pantalla: "SEG-02", accion: "EDITAR" },
    ]);
    expect(alternarPermiso(inicial, "SEG-02", "EDITAR", aplicables)).toEqual(new Set([clave("SEG-02", "VER")]));
  });

  it("no modifica el conjunto original", () => {
    const inicial = new Set();
    alternarPermiso(inicial, "SEG-02", "VER", aplicables);
    expect(inicial.size).toBe(0);
  });

  it("convierte entre conjunto y lista y compara", () => {
    const lista = [
      { pantalla: "SEG-03", accion: "VER" },
      { pantalla: "SEG-02", accion: "VER" },
    ];
    const c = conjuntoDePermisos(lista);
    expect(listaDePermisos(c)).toEqual([lista[1], lista[0]]);
    expect(mismosPermisos(c, conjuntoDePermisos([...lista].reverse()))).toBe(true);
    expect(mismosPermisos(c, new Set([clave("SEG-02", "VER")]))).toBe(false);
  });

  it("agrupa las pantallas por módulo en orden", () => {
    const g = agruparPorModulo([
      { moduloCodigo: "seg", moduloNombre: "Seguridad", codigo: "SEG-02" },
      { moduloCodigo: "seg", moduloNombre: "Seguridad", codigo: "SEG-03" },
      { moduloCodigo: "cfg", moduloNombre: "Configuración", codigo: "CFG-01" },
    ]);
    expect(g.map((x) => [x.codigo, x.pantallas.length])).toEqual([
      ["seg", 2],
      ["cfg", 1],
    ]);
  });
});

describe("política de contraseñas", () => {
  const fallas = (nueva, actual) =>
    reglasContrasena(nueva, actual)
      .filter((r) => !r.cumple)
      .map((r) => r.texto);

  it("una contraseña válida cumple todo", () => {
    expect(fallas("NuevaClave456", "Anterior123")).toEqual([]);
  });

  it("detecta cada regla incumplida", () => {
    expect(fallas("debil", "x")).toEqual(["8 caracteres o más", "Una letra mayúscula", "Un número"]);
    expect(fallas("SOLOMAYUS1", "x")).toEqual(["Una letra minúscula"]);
    expect(fallas("Correcta123", "Correcta123")).toEqual(["Distinta de la actual"]);
  });

  it("acepta mayúsculas y minúsculas con tilde o eñe", () => {
    expect(fallas("ÑANDÚñandú1", "x")).toEqual([]);
  });
});
