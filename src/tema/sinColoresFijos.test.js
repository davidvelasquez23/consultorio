// Regla: todos los colores salen de variables CSS; ningún componente usa colores fijos.
// Solo src/tema/ puede tener valores de color.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const SRC = fileURLToPath(new URL("..", import.meta.url));

// #RGB, #RRGGBB, #RRGGBBAA y funciones de color.
const LITERAL = /#[0-9A-Fa-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;
// En CSS: un nombre de color como valor de una propiedad.
const NOMBRADO_CSS = /:\s*[^;{}]*\b(?:white|black|red|green|blue|gray|grey|crimson|orange|yellow|purple|pink|navy|teal|silver)\b/i;
// En JSX: estilos en línea como { color: "crimson" }.
const NOMBRADO_JSX = /\b(?:color|background\w*|border\w*|fill|stroke)\s*:\s*["'`][^"'`]*\b(?:white|black|red|green|blue|gray|grey|crimson|orange|yellow|purple|pink|navy|teal|silver)\b/i;

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

function tieneColorFijo(archivo, linea) {
  if (LITERAL.test(linea)) return true;
  return archivo.endsWith(".css") ? NOMBRADO_CSS.test(linea) : NOMBRADO_JSX.test(linea);
}

it("ningún archivo fuera de src/tema usa colores fijos", () => {
  const infracciones = archivos(SRC)
    .filter((f) => /\.(css|jsx?)$/.test(f) && !/\.test\.jsx?$/.test(f))
    .filter((f) => !relative(SRC, f).startsWith("tema" + sep))
    .flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .map((linea, i) => ({ linea, i }))
        .filter(({ linea }) => tieneColorFijo(f, linea))
        .map(({ linea, i }) => `${relative(SRC, f)}:${i + 1}: ${linea.trim()}`)
    );
  expect(infracciones).toEqual([]);
});

it("el detector reconoce colores fijos", () => {
  expect(tieneColorFijo("a.css", "  color: #1f2937;")).toBe(true);
  expect(tieneColorFijo("a.css", "  background: rgb(0 0 0);")).toBe(true);
  expect(tieneColorFijo("a.css", "  border-color: crimson;")).toBe(true);
  expect(tieneColorFijo("a.jsx", '<p style={{ color: "crimson" }}>')).toBe(true);
  expect(tieneColorFijo("a.css", "  color: var(--color-texto);")).toBe(false);
  expect(tieneColorFijo("a.jsx", "<p>Color del texto en blanco o negro</p>")).toBe(false);
});
