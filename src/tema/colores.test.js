import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BLANCO,
  NEGRO,
  PARTE_MENU_ACTIVO,
  PARTE_MENU_GRUPO,
  aplicarColores,
  contraste,
  esColorValido,
  fondoMenuActivo,
  fondoMenuGrupo,
  luminancia,
  textoSobre,
} from "./colores.js";

describe("texto sobre los colores del consultorio", () => {
  it("es blanco sobre colores oscuros", () => {
    for (const c of ["#000000", "#1F5F8B", "#0B3D2E", "#7A1F1F", "#333333"]) expect(textoSobre(c)).toBe(BLANCO);
  });

  it("es negro sobre colores claros", () => {
    for (const c of ["#FFFFFF", "#F5F5DC", "#FFD700", "#A7F3D0", "#2A9D8F"]) expect(textoSobre(c)).toBe(NEGRO);
  });

  it("siempre elige el de mayor contraste", () => {
    for (let i = 0; i < 300; i++) {
      const c = "#" + Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, "0").toUpperCase();
      const elegido = textoSobre(c);
      const otro = elegido === BLANCO ? NEGRO : BLANCO;
      expect(contraste(c, elegido)).toBeGreaterThanOrEqual(contraste(c, otro));
      // Con blanco o negro siempre se alcanza al menos 4.5:1 (WCAG AA) sobre cualquier color.
      expect(contraste(c, elegido)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("acepta solo #RRGGBB", () => {
    expect(esColorValido("#1F5F8B")).toBe(true);
    for (const c of ["1F5F8B", "#1F5F8", "#1F5F8G", "azul", "", null, undefined]) expect(esColorValido(c)).toBe(false);
  });
});

function raizFalsa() {
  const valores = {};
  return { valores, style: { setProperty: (k, v) => (valores[k] = v) } };
}

describe("aplicarColores", () => {
  it("pone los colores y calcula el texto", () => {
    const raiz = raizFalsa();
    aplicarColores({ colorPrimario: "#FFD700", colorSecundario: "#0B3D2E" }, raiz);
    expect(raiz.valores).toEqual({
      "--color-primario": "#FFD700",
      "--color-texto-primario": NEGRO,
      "--color-texto-menu-grupo": NEGRO,
      "--color-texto-menu-activo": NEGRO,
      "--color-secundario": "#0B3D2E",
      "--color-texto-secundario": BLANCO,
    });
  });

  it("ignora valores inválidos y deja los predeterminados", () => {
    const raiz = raizFalsa();
    aplicarColores({ colorPrimario: "rojo", colorSecundario: undefined }, raiz);
    expect(raiz.valores).toEqual({});
  });
});

describe("grupo abierto del menú", () => {
  // Todo el cubo de colores, de 15 en 15 por canal.
  const pasos = Array.from({ length: 18 }, (_, i) => i * 15);
  const hex = (...rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase();
  const colores = pasos.flatMap((r) => pasos.flatMap((g) => pasos.map((b) => hex(r, g, b))));

  it("es más oscuro que el menú y su opción activa, más clara que el grupo, con cualquier primario", () => {
    const fallas = colores.filter(
      (c) =>
        (c !== NEGRO && luminancia(fondoMenuGrupo(c)) >= luminancia(c)) ||
        luminancia(fondoMenuActivo(c)) <= luminancia(fondoMenuGrupo(c))
    );
    expect(fallas).toEqual([]);
  });

  it("el texto alcanza 4.5:1 sobre los dos fondos con cualquier primario", () => {
    const fallas = colores.filter((c) =>
      [fondoMenuGrupo(c), fondoMenuActivo(c)].some((fondo) => contraste(fondo, textoSobre(fondo)) < 4.5)
    );
    expect(fallas).toEqual([]);
  });

  it("con un primario de tono medio, el texto del grupo no es el del menú", () => {
    const raiz = raizFalsa();
    aplicarColores({ colorPrimario: "#2A9D8F" }, raiz);
    expect(raiz.valores["--color-texto-primario"]).toBe(NEGRO);
    expect(raiz.valores["--color-texto-menu-grupo"]).toBe(BLANCO);
  });
});

describe("predeterminados de tema.css", () => {
  const css = readFileSync(new URL("./tema.css", import.meta.url), "utf8");
  const variable = (n) => css.match(new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`))[1];

  it("son los de la base (#1F5F8B y #2A9D8F) con su texto calculado", () => {
    expect(variable("color-primario")).toBe("#1F5F8B");
    expect(variable("color-secundario")).toBe("#2A9D8F");
    expect(variable("color-texto-primario")).toBe(textoSobre("#1F5F8B"));
    expect(variable("color-texto-secundario")).toBe(textoSobre("#2A9D8F"));
    expect(variable("color-texto-menu-grupo")).toBe(textoSobre(fondoMenuGrupo("#1F5F8B")));
    expect(variable("color-texto-menu-activo")).toBe(textoSobre(fondoMenuActivo("#1F5F8B")));
  });

  it("los fondos del menú usan las mismas partes que el cálculo del texto", () => {
    expect(css).toContain(`color-mix(in oklab, var(--color-primario) ${PARTE_MENU_GRUPO * 100}%, #000000)`);
    expect(css).toContain(`color-mix(in srgb, var(--color-menu-grupo) ${PARTE_MENU_ACTIVO * 100}%, #FFFFFF)`);
  });
});
