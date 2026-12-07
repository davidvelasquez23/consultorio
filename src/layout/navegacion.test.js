import { Circle } from "lucide-react";
import { describe, expect, it } from "vitest";
import { ICONOS_MODULO, ICONOS_PANTALLA, iconoPantalla, iniciales, moduloDeRuta, tituloDeRuta } from "./navegacion.js";

// Las 46 pantallas con permisos y los 10 módulos de seg.pantalla / seg.modulo (V006).
const PANTALLAS = [
  "DSH-01",
  ...["PAC-01", "PAC-02"],
  ...["CLI-01", "CLI-02", "CLI-03", "CLI-04", "CLI-05"],
  ...["FAC-01", "FAC-03", "FAC-04", "FAC-05"],
  ...["INV-01", "INV-02", "INV-03", "INV-04", "INV-05"],
  ...["EGR-01", "EGR-02"],
  ...Array.from({ length: 10 }, (_, i) => `REP-${String(i + 1).padStart(2, "0")}`),
  ...Array.from({ length: 8 }, (_, i) => `MNT-0${i + 1}`),
  ...["CFG-01", "CFG-02", "CFG-03", "CFG-04", "CFG-05", "CFG-06"],
  ...["SEG-02", "SEG-03", "SEG-04", "SEG-05", "SEG-06"],
];
const MODULOS = ["dsh", "pac", "cli", "fac", "inv", "egr", "rep", "mnt", "cfg", "seg"];

describe("íconos", () => {
  it("cada pantalla y cada módulo tiene un ícono que existe en lucide-react", () => {
    expect(PANTALLAS).toHaveLength(48); // 47 con permisos (CFG-06 desde la Fase 4C) + SEG-05
    for (const c of PANTALLAS) expect(ICONOS_PANTALLA[c], c).toBeTruthy();
    for (const m of MODULOS) expect(ICONOS_MODULO[m], m).toBeTruthy();
  });

  it("un código desconocido usa un ícono genérico", () => {
    expect(iconoPantalla("XXX-99")).toBe(Circle);
  });
});

describe("iniciales", () => {
  it.each([
    ["Clínica San José", "CJ"],
    ["Juan Carlos Pérez", "JP"],
    ["Consultorio de la Familia", "CF"],
    ["admin", "A"],
    ["  ñandú  ", "Ñ"],
    ["", "?"],
    [null, "?"],
  ])("%s → %s", (texto, esperado) => {
    expect(iniciales(texto)).toBe(esperado);
  });
});

describe("título según la ruta", () => {
  const MENU = [
    {
      codigo: "seg",
      nombre: "Seguridad",
      pantallas: [{ codigo: "SEG-02", nombre: "Usuarios", ruta: "/seg/SEG-02", acciones: ["VER"] }],
    },
  ];

  it("pantalla del menú con su módulo", () => {
    expect(tituloDeRuta(MENU, "/seg/SEG-02")).toEqual({ modulo: "Seguridad", titulo: "Usuarios" });
    expect(tituloDeRuta(MENU, "/seg/SEG-02/")).toEqual({ modulo: "Seguridad", titulo: "Usuarios" });
  });

  it("rutas fijas sin permiso propio", () => {
    expect(tituloDeRuta(MENU, "/").titulo).toBe("Inicio");
    expect(tituloDeRuta(null, "/seg/SEG-05")).toEqual({ modulo: "Seguridad", titulo: "Cambiar contraseña" });
  });

  it("ruta desconocida o menú cargando: sin título", () => {
    expect(tituloDeRuta(null, "/seg/SEG-02").titulo).toBe("");
  });

  it("módulo que contiene la ruta abierta", () => {
    expect(moduloDeRuta(MENU, "/seg/SEG-02")).toBe("seg");
    expect(moduloDeRuta(MENU, "/")).toBeNull();
  });
});
