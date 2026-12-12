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

function hexDeRgb(rgb) {
  return "#" + rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("").toUpperCase();
}

// Partes del color de partida en los color-mix de tema.css (--color-menu-grupo y --color-menu-activo). Aquí solo se
// repite la cuenta para elegir el texto; colores.test.js comprueba que coincidan con el CSS.
export const PARTE_MENU_GRUPO = 0.8;
export const PARTE_MENU_ACTIVO = 0.82;

// Fondo del grupo abierto del menú. Mezclar con negro en oklab multiplica la luz lineal de cada canal por parte³.
export function fondoMenuGrupo(primario) {
  return hexDeRgb(
    hexARgb(primario).map((c) => {
      const s = c / 255;
      const luz = (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * PARTE_MENU_GRUPO ** 3;
      return 255 * (luz <= 0.0031308 ? luz * 12.92 : 1.055 * luz ** (1 / 2.4) - 0.055);
    })
  );
}

// Fondo de la opción activa dentro del grupo abierto: el del grupo aclarado con blanco (srgb).
export function fondoMenuActivo(primario) {
  return hexDeRgb(hexARgb(fondoMenuGrupo(primario)).map((c) => c * PARTE_MENU_ACTIVO + 255 * (1 - PARTE_MENU_ACTIVO)));
}

// Aplica los colores del consultorio. Un valor inválido deja el predeterminado de tema.css.
export function aplicarColores({ colorPrimario, colorSecundario } = {}, raiz = document.documentElement) {
  if (esColorValido(colorPrimario)) {
    raiz.style.setProperty("--color-primario", colorPrimario);
    raiz.style.setProperty("--color-texto-primario", textoSobre(colorPrimario));
    raiz.style.setProperty("--color-texto-menu-grupo", textoSobre(fondoMenuGrupo(colorPrimario)));
    raiz.style.setProperty("--color-texto-menu-activo", textoSobre(fondoMenuActivo(colorPrimario)));
  }
  if (esColorValido(colorSecundario)) {
    raiz.style.setProperty("--color-secundario", colorSecundario);
    raiz.style.setProperty("--color-texto-secundario", textoSobre(colorSecundario));
  }
}
