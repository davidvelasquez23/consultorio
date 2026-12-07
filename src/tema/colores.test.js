import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BLANCO, NEGRO, aplicarColores, contraste, esColorValido, textoSobre } from "./colores.js";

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

describe("aplicarColores", () => {
  function raizFalsa() {
    const valores = {};
    return { valores, style: { setProperty: (k, v) => (valores[k] = v) } };
  }

  it("pone los colores y calcula el texto", () => {
    const raiz = raizFalsa();
    aplicarColores({ colorPrimario: "#FFD700", colorSecundario: "#0B3D2E" }, raiz);
    expect(raiz.valores).toEqual({
      "--color-primario": "#FFD700",
      "--color-texto-primario": NEGRO,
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

describe("predeterminados de tema.css", () => {
  const css = readFileSync(new URL("./tema.css", import.meta.url), "utf8");
  const variable = (n) => css.match(new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`))[1];

  it("son los de la base (#1F5F8B y #2A9D8F) con su texto calculado", () => {
    expect(variable("color-primario")).toBe("#1F5F8B");
    expect(variable("color-secundario")).toBe("#2A9D8F");
    expect(variable("color-texto-primario")).toBe(textoSobre("#1F5F8B"));
    expect(variable("color-texto-secundario")).toBe(textoSobre("#2A9D8F"));
  });
});
