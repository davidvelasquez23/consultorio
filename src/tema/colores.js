// Colores del consultorio (CFG-01): validación, cálculo del texto y aplicación a las variables CSS.

export const BLANCO = "#FFFFFF";
export const NEGRO = "#000000";

const FORMATO = /^#[0-9A-Fa-f]{6}$/;

export function esColorValido(hex) {
  return typeof hex === "string" && FORMATO.test(hex);
}

function hexARgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// Luminancia relativa según WCAG 2.x.
export function luminancia(hex) {
  const [r, g, b] = hexARgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(hexA, hexB) {
  const [claro, oscuro] = [luminancia(hexA), luminancia(hexB)].sort((a, b) => b - a);
  return (claro + 0.05) / (oscuro + 0.05);
}

// Blanco o negro: el que tenga mayor contraste sobre el color dado (empate: blanco).
export function textoSobre(hex) {
  return contraste(hex, BLANCO) >= contraste(hex, NEGRO) ? BLANCO : NEGRO;
}

// Aplica los colores del consultorio. Un valor inválido deja el predeterminado de tema.css.
export function aplicarColores({ colorPrimario, colorSecundario } = {}, raiz = document.documentElement) {
  if (esColorValido(colorPrimario)) {
    raiz.style.setProperty("--color-primario", colorPrimario);
    raiz.style.setProperty("--color-texto-primario", textoSobre(colorPrimario));
  }
  if (esColorValido(colorSecundario)) {
    raiz.style.setProperty("--color-secundario", colorSecundario);
    raiz.style.setProperty("--color-texto-secundario", textoSobre(colorSecundario));
  }
}
