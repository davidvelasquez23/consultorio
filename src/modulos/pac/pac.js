// Reglas puras de PAC-01 y PAC-02 (se prueban en pac.test.js). La base vuelve a validar todo.
// Las fechas viajan como texto de Honduras ("yyyy-MM-dd" y "yyyy-MM-ddTHH:mm"): se calculan con
// Date.UTC para que la zona del navegador no las corra.

import { DIAS_SEMANA } from "../cfg/cfg.js";

// ---------- Identificación ----------

export const TIPOS_IDENTIFICACION = [
  { codigo: "IDENTIDAD", nombre: "Identidad" },
  { codigo: "PASAPORTE", nombre: "Pasaporte" },
];

export const TIPOS_SANGRE = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Sin espacios ni guiones; el pasaporte en mayúsculas (igual que la base).
export const limpiarIdentificacion = (numero) => (numero ?? "").replace(/[\s-]/g, "").toUpperCase();

// Identidad 0801199012345 → 0801-1990-12345 (mientras se escribe, también con menos dígitos).
export function formatearIdentidad(numero) {
  const d = (numero ?? "").replace(/\D/g, "").slice(0, 13);
  if (d.length <= 4) return d;
  if (d.length <= 8) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return `${d.slice(0, 4)}-${d.slice(4, 8)}-${d.slice(8)}`;
}

// Error de la identificación, o null. Opcional: tipo y número van juntos (F4A-1).
export function errorDeIdentificacion(tipo, numero) {
  const n = limpiarIdentificacion(numero);
  if (!tipo && !n) return null;
  if (!tipo) return "Elija el tipo de identificación.";
  if (!n) return "Escriba el número o deje el tipo vacío.";
  if (tipo === "IDENTIDAD" && !/^\d{13}$/.test(n)) return "La identidad debe tener 13 dígitos (0801-1990-12345).";
  if (tipo === "PASAPORTE" && !/^[A-Z0-9]{1,20}$/.test(n)) return "Solo letras y números, hasta 20.";
  return null;
}

export const errorDeRtnPaciente = (rtn) => (!rtn || /^\d{14}$/.test(rtn) ? null : "El RTN debe tener 14 dígitos, sin guiones.");

export const errorDeCorreo = (correo) =>
  !correo?.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo.trim()) ? null : "El correo no tiene un formato válido.";

// Fecha de nacimiento: obligatoria, desde 1900 y no futura (hoy = "yyyy-MM-dd" de Honduras).
export function errorDeNacimiento(fecha, hoy) {
  if (!fecha) return "La fecha de nacimiento es obligatoria.";
  if (fecha < "1900-01-01") return "Debe ser del año 1900 en adelante.";
  if (hoy && fecha > hoy) return "No puede ser futura.";
  return null;
}

// ---------- Fechas ----------

const aUtc = (iso) => {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};
const deUtc = (f) => f.toISOString().slice(0, 10);

export const sumarDias = (iso, dias) => {
  const f = aUtc(iso);
  f.setUTCDate(f.getUTCDate() + dias);
  return deUtc(f);
};

// Lunes de la semana de la fecha.
export const lunesDe = (iso) => sumarDias(iso, -((aUtc(iso).getUTCDay() + 6) % 7));

// Código del día (LU … DO), como AGENDA_DIAS.
export const diaCodigo = (iso) => DIAS_SEMANA[(aUtc(iso).getUTCDay() + 6) % 7].codigo;

export const diaNombre = (iso) => DIAS_SEMANA[(aUtc(iso).getUTCDay() + 6) % 7].nombre;

// "lunes 7 de diciembre" (sin año) o con año.
export function fechaLarga(iso, conAnio = false) {
  const f = aUtc(iso);
  return f.toLocaleDateString("es-HN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(conAnio ? { year: "numeric" } : {}),
  });
}

// Edad a una fecha: "34 años", "8 meses", "12 días".
export function edad(nacimiento, hoy) {
  if (!nacimiento || !hoy) return "";
  const [an, mn, dn] = nacimiento.split("-").map(Number);
  const [ah, mh, dh] = hoy.split("-").map(Number);
  let meses = (ah - an) * 12 + (mh - mn);
  if (dh < dn) meses -= 1;
  if (meses < 0) return "";
  if (meses >= 12) {
    const anios = Math.floor(meses / 12);
    return anios === 1 ? "1 año" : `${anios} años`;
  }
  if (meses >= 1) return meses === 1 ? "1 mes" : `${meses} meses`;
  const dias = Math.round((aUtc(hoy) - aUtc(nacimiento)) / 86400000);
  return dias === 1 ? "1 día" : `${dias} días`;
}

// ---------- Horas ----------

export const minutos = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// "2026-12-07T09:30:00" → "09:30"
export const horaDe = (fechaHora) => fechaHora.slice(11, 16);

// Franjas de la agenda: inicio de cada cita posible, de horaInicio a horaFin (la última termina a tiempo).
export function franjas(horaInicio, horaFin, duracion) {
  const lista = [];
  const fin = minutos(horaFin);
  for (let m = minutos(horaInicio); m + duracion <= fin; m += duracion) lista.push(hhmm(m));
  return lista;
}

// ¿La cita (o franja) ya pasó? ahora = "yyyy-MM-ddTHH:mm:ss" de Honduras.
export const yaPaso = (fecha, hora, ahora) => `${fecha}T${hora}` < ahora.slice(0, 16);

// Días de la vista: el día, o los días de atención de la semana.
export function diasDeVista(vista, fecha, diasAtencion) {
  if (vista === "dia") return [fecha];
  const lunes = lunesDe(fecha);
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)).filter((d) => diasAtencion.includes(diaCodigo(d)));
}

// Rango a consultar para la vista: { desde, hasta }.
export function rangoDeVista(vista, fecha) {
  if (vista === "dia") return { desde: fecha, hasta: fecha };
  const lunes = lunesDe(fecha);
  return { desde: lunes, hasta: sumarDias(lunes, 6) };
}

export const ESTADOS_CITA = {
  PROGRAMADA: { texto: "Programada", tipo: "info" },
  ATENDIDA: { texto: "Atendida", tipo: "exito" },
  CANCELADA: { texto: "Cancelada", tipo: "neutra" },
};

// ---------- Estado del paciente (Fase 9D) ----------
// Desactivar y reactivar piden motivo (PAC-01 · EDITAR). Un inactivo no recibe citas, atenciones, documentos ni
// consumos (lo rechaza la base); su expediente se sigue consultando. No se desactiva con citas programadas a futuro.
export function cambioDeEstado(p) {
  const nombre = `${p.nombres} ${p.apellidos}`;
  return p.activo
    ? {
        activo: false,
        titulo: `Desactivar a ${nombre}`,
        boton: "Desactivar",
        descripcion:
          "No aparecerá en las búsquedas para crear citas, atenciones, facturas ni consumos, y no se le crearán recetas, incapacidades ni antecedentes. Su expediente y su historial se siguen consultando e imprimiendo. No se puede desactivar si tiene citas programadas a futuro.",
        mensaje: `Paciente ${nombre} desactivado.`,
      }
    : {
        activo: true,
        titulo: `Reactivar a ${nombre}`,
        boton: "Reactivar",
        descripcion: "Vuelve a aparecer en las búsquedas y puede recibir citas, atenciones, facturas y consumos.",
        mensaje: `Paciente ${nombre} reactivado.`,
      };
}

// Aviso para un paciente inactivo (expediente y PAC-01).
export const avisoPacienteInactivo = (p) =>
  `Paciente inactivo${p.motivoEstado ? ` (${p.motivoEstado})` : ""}: no se le registran citas, atenciones, recetas, incapacidades, antecedentes, facturas ni consumos. Reactívelo en Pacientes.`;

// Propiedades de los botones que registran algo nuevo del paciente: deshabilitados, con el porqué, si está inactivo.
export const deshabilitadoSiInactivo = (p) =>
  p.activo ? {} : { disabled: true, title: "El paciente está inactivo: reactívelo en Pacientes." };
