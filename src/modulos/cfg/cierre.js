// CFG-05 Cierre de mes (Fase 9C): funciones puras (se prueban en cierre.test.js). La base valida todo; esto solo
// ayuda a la vista. También las usan INV-02, EGR-01, EGR-02 y FAC-05 para avisar de un mes cerrado.

// "yyyy-MM" de una fecha "yyyy-MM-dd" o "yyyy-MM-ddTHH:mm:ss".
export const mesDeFecha = (fecha) => String(fecha ?? "").slice(0, 7);

// "MM/yyyy".
export const textoMes = (anio, mes) => `${String(mes).padStart(2, "0")}/${anio}`;

// "MM/yyyy" de "yyyy-MM" o de una fecha.
export function textoMesDeFecha(fecha) {
  const m = mesDeFecha(fecha);
  return m.length === 7 ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : "";
}

// ¿El mes de la fecha está cerrado? Los cierres van en orden y los meses anteriores al primero también están
// cerrados: basta comparar con el último mes cerrado ("yyyy-MM" de GET /api/sistema/fecha, o null).
export function mesCerrado(fecha, ultimoMesCerrado) {
  const m = mesDeFecha(fecha);
  return Boolean(ultimoMesCerrado) && m.length === 7 && m <= ultimoMesCerrado;
}

// Aviso de una fecha en un mes cerrado: "El mes 03/2026 está cerrado: <consecuencia>"
export const avisoMesCerrado = (fecha, consecuencia) => `El mes ${textoMesDeFecha(fecha)} está cerrado: ${consecuencia}`;

// ---------- Pantalla CFG-05 ----------

export const ACCIONES_HISTORIAL = {
  CIERRE: { texto: "Cierre", tipo: "exito" },
  REAPERTURA: { texto: "Reapertura", tipo: "aviso" },
};

// Los avisos del cierre (no lo impiden): cajas abiertas y existencias negativas.
export function cantidadDeAvisos(avisos) {
  return (avisos?.cajasAbiertas?.length ?? 0) + (avisos?.existenciasNegativas?.length ?? 0);
}

// La API devuelve solo los datos: los mensajes de resultado se arman aquí.
export const mensajeCierre = ({ anio, mes }) => `Mes ${textoMes(anio, mes)} cerrado.`;
export const mensajeReapertura = ({ anio, mes }) => `Mes ${textoMes(anio, mes)} reabierto.`;

// Título de una foto del historial.
export const tituloFoto = (f) => `Foto del cierre de ${textoMes(f.anio, f.mes)} · versión ${f.version}`;

// REP-03 se calcula en vivo (decisión de la 9C). Si el rango consultado empieza en un mes cerrado, se avisa que la
// foto oficial de los meses cerrados está en CFG-05. desde: "yyyy-MM-dd"; null si no hay aviso.
export function avisoReporteEnVivo(desde, ultimoMesCerrado) {
  if (!mesCerrado(desde, ultimoMesCerrado)) return null;
  return (
    `Los meses hasta ${textoMesDeFecha(ultimoMesCerrado)} están cerrados. Este reporte se calcula en vivo; ` +
    "la foto oficial de cada mes cerrado está en Configuración · Cierre de mes (CFG-05)."
  );
}
