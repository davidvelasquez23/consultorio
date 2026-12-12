// Reglas puras del expediente (CLI-01 a CLI-05); se prueban en cli.test.js. La base vuelve a validar
// todo: aquí solo se avisa antes de enviar, con los mismos rangos (vienen de cli.signo_vital).

// ---------- Pantallas ----------

export const PANTALLAS = [
  { codigo: "CLI-01", nombre: "Antecedentes" },
  { codigo: "CLI-02", nombre: "Atenciones" },
  { codigo: "CLI-03", nombre: "Recetas" },
  { codigo: "CLI-04", nombre: "Adjuntos" },
  { codigo: "CLI-05", nombre: "Historial" },
];

// Primera pantalla del expediente que el rol puede ver, o null.
export const primeraPantalla = (puede) => PANTALLAS.find((p) => puede(p.codigo, "VER"))?.codigo ?? null;

// Ruta del expediente de un paciente en una pantalla.
export const rutaExpediente = (codigo, pacienteId) => `/cli/${codigo}?paciente=${pacienteId}`;

// ---------- CLI-01 Antecedentes ----------

export const TIPOS_ANTECEDENTE = [
  { codigo: "ALERGIA", nombre: "Alergia", grupo: "Alergias" },
  { codigo: "CRONICA", nombre: "Enfermedad crónica", grupo: "Enfermedades crónicas" },
  { codigo: "CIRUGIA", nombre: "Cirugía", grupo: "Cirugías" },
  { codigo: "MEDICAMENTO", nombre: "Medicamento", grupo: "Medicamentos" },
];

// Alergias vigentes: la alerta del expediente.
export const alergiasVigentes = (antecedentes) =>
  (antecedentes ?? []).filter((a) => a.tipo === "ALERGIA" && a.vigente).map((a) => a.descripcion);

// Antecedentes agrupados por tipo, en el orden de TIPOS_ANTECEDENTE (solo los grupos con datos).
export const agruparAntecedentes = (antecedentes) =>
  TIPOS_ANTECEDENTE.map((t) => ({ ...t, items: (antecedentes ?? []).filter((a) => a.tipo === t.codigo) })).filter(
    (g) => g.items.length > 0
  );

// ---------- CLI-02 Signos vitales ----------

const PRESION = ["presionSistolica", "presionDiastolica"];

// Cantidad de decimales escritos ("36.50" cuenta 1, como trim_scale en la base).
const decimalesDe = (texto) => {
  const parte = texto.split(".")[1] ?? "";
  return parte.replace(/0+$/, "").length;
};

const numeroTexto = (valor) => String(Number(valor));

// Error de un signo, o null. texto vacío = no se tomó.
export function errorDeSigno(signo, texto) {
  const t = String(texto ?? "").trim().replace(",", ".");
  if (!t) return null;
  if (!/^-?\d+(\.\d+)?$/.test(t)) return `${signo.nombre} debe ser un número.`;
  const v = Number(t);
  if (v < signo.minimo || v > signo.maximo)
    return `Entre ${numeroTexto(signo.minimo)} y ${numeroTexto(signo.maximo)} ${signo.unidad}.`;
  if (decimalesDe(t) > signo.decimales)
    return signo.decimales === 0 ? "Sin decimales." : `Hasta ${signo.decimales} decimal${signo.decimales > 1 ? "es" : ""}.`;
  return null;
}

// Errores por código ({ codigo: mensaje }). La presión lleva los dos valores o ninguno.
export function erroresDeSignos(signos, valores) {
  const errores = {};
  for (const s of signos) {
    const e = errorDeSigno(s, valores[s.codigo]);
    if (e) errores[s.codigo] = e;
  }
  const [sis, dia] = PRESION.map((c) => String(valores[c] ?? "").trim());
  if (!errores.presionSistolica && !errores.presionDiastolica && Boolean(sis) !== Boolean(dia)) {
    errores[sis ? "presionDiastolica" : "presionSistolica"] = "La presión lleva sistólica y diastólica.";
  }
  return errores;
}

// Valores del formulario → SignosVitalesDto (número o null).
export function signosParaEnviar(signos, valores) {
  const r = {};
  for (const s of signos) {
    const t = String(valores[s.codigo] ?? "").trim().replace(",", ".");
    r[s.codigo] = t ? Number(t) : null;
  }
  return r;
}

// SignosVitalesDto → valores del formulario (texto).
export function signosAFormulario(signos, dto) {
  const r = {};
  for (const s of signos) r[s.codigo] = dto?.[s.codigo] == null ? "" : String(dto[s.codigo]);
  return r;
}

// IMC = peso / talla² (talla en cm), redondeado a 1 decimal como la columna generada. null si falta algo.
export function calcularImc(peso, talla) {
  const p = Number(String(peso ?? "").replace(",", "."));
  const t = Number(String(talla ?? "").replace(",", "."));
  if (!p || !t || p <= 0 || t <= 0) return null;
  return Math.round((p / (t / 100) ** 2) * 10) / 10;
}

// Signos tomados de una atención, para mostrar: [{ codigo, nombre, texto }]. La presión va junta.
export function signosTomados(signos, dto) {
  if (!dto) return [];
  const lista = [];
  if (dto.presionSistolica != null)
    lista.push({ codigo: "presion", nombre: "Presión arterial", texto: `${dto.presionSistolica}/${dto.presionDiastolica} mmHg` });
  for (const s of signos) {
    if (PRESION.includes(s.codigo) || dto[s.codigo] == null) continue;
    lista.push({ codigo: s.codigo, nombre: s.nombre, texto: `${dto[s.codigo]} ${s.unidad}` });
  }
  if (dto.imc != null) lista.push({ codigo: "imc", nombre: "IMC", texto: `${dto.imc} kg/m²` });
  return lista;
}

// Signos de una impresión ([{ codigo, nombre, valor, unidad }] en snake_case): la presión va junta.
export function signosDeImpresion(lista) {
  const sis = lista?.find((s) => s.codigo === "presion_sistolica");
  const dia = lista?.find((s) => s.codigo === "presion_diastolica");
  const resto = (lista ?? [])
    .filter((s) => s !== sis && s !== dia)
    .map((s) => ({ codigo: s.codigo, nombre: s.nombre, texto: `${s.valor} ${s.unidad}` }));
  return sis && dia ? [{ codigo: "presion", nombre: "Presión arterial", texto: `${sis.valor}/${dia.valor} ${sis.unidad}` }, ...resto] : resto;
}

// ---------- CLI-03 Recetas ----------

export const lineaVacia = () => ({
  clave: Math.random().toString(36).slice(2),
  articuloId: null,
  medicamento: "",
  presentacion: "",
  indicaciones: "",
  duracion: "",
  cantidad: "",
});

// Errores de la receta: [{ indice, mensaje }]. Igual que cli.fn_receta_crear.
export function erroresDeReceta(lineas) {
  if (!lineas.length) return [{ indice: null, mensaje: "La receta debe tener al menos un medicamento." }];
  const errores = [];
  lineas.forEach((l, i) => {
    if (!l.articuloId && !l.medicamento.trim()) errores.push({ indice: i, mensaje: "Escriba el medicamento o elíjalo de los artículos." });
    if (!l.indicaciones.trim()) errores.push({ indice: i, mensaje: "Escriba la dosis o las indicaciones." });
    const c = String(l.cantidad ?? "").trim();
    if (c && (!/^\d+$/.test(c) || Number(c) < 1 || Number(c) > 9999))
      errores.push({ indice: i, mensaje: "La cantidad debe ser un número entero de 1 a 9999." });
  });
  return errores;
}

// Líneas del formulario → RecetaLineaRequest.
export const lineasParaEnviar = (lineas) =>
  lineas.map((l) => ({
    articuloId: l.articuloId,
    medicamento: l.articuloId ? null : l.medicamento.trim(),
    presentacion: l.articuloId ? null : l.presentacion.trim() || null,
    indicaciones: l.indicaciones.trim(),
    duracion: l.duracion.trim() || null,
    cantidad: String(l.cantidad ?? "").trim() ? Number(l.cantidad) : null,
  }));

export const ESTADOS_DOCUMENTO = {
  VIGENTE: { texto: "Vigente", tipo: "exito" },
  ANULADA: { texto: "Anulada", tipo: "error" },
  ANULADO: { texto: "Anulado", tipo: "error" },
};

// ---------- CLI-02 Notas aclaratorias, constancias e incapacidades (Fase 9A) ----------

export const MAXIMO_TEXTO_CLINICO = 2000;

export const TIPOS_CONSTANCIA = {
  CONSTANCIA: { texto: "Constancia", titulo: "Constancia médica" },
  INCAPACIDAD: { texto: "Incapacidad", titulo: "Incapacidad médica" },
};

// Plantillas de la constancia común: llenan el texto con los datos del paciente y se editan antes de guardar.
// En la base se guarda solo el texto final.
export const PLANTILLAS_CONSTANCIA = [
  { codigo: "ASISTENCIA", nombre: "Asistencia a consulta" },
  { codigo: "BUENA_SALUD", nombre: "Buena salud" },
  { codigo: "EDUCATIVO", nombre: "Para centro educativo" },
  { codigo: "BLANCO", nombre: "En blanco" },
];

// "2026-12-07T09:30:00" → { fecha: "07/12/2026", hora: "09:30" }
const partesFecha = (iso) => ({ fecha: fechaHora(iso).slice(0, 10), hora: iso?.slice(11, 16) ?? "" });

// Texto de una plantilla con el paciente ({ nombres, apellidos, identificacion, sexo }) y la atención ({ fecha }).
export function textoPlantilla(codigo, paciente, atencion) {
  const nombre = `${paciente.nombres} ${paciente.apellidos}`;
  const quien = paciente.identificacion ? `${nombre}, con identificación ${paciente.identificacion},` : `${nombre}`;
  const { fecha, hora } = partesFecha(atencion.fecha);
  const evaluado = paciente.sexo === "F" ? "evaluada" : "evaluado";
  switch (codigo) {
    case "ASISTENCIA":
      return `Por medio de la presente hago constar que ${quien} asistió a consulta médica el ${fecha} a las ${hora}.`;
    case "BUENA_SALUD":
      return `Por medio de la presente hago constar que ${quien} fue ${evaluado} en consulta médica el ${fecha} y, al momento del examen, se encuentra en buen estado de salud.`;
    case "EDUCATIVO":
      return `Por medio de la presente hago constar que ${quien} asistió a consulta médica el ${fecha} a las ${hora}. Se extiende la presente para ser presentada en su centro educativo.`;
    default:
      return "";
  }
}

// "Copiar diagnóstico": agrega el diagnóstico de la atención al final del texto (solo si el médico lo pide).
export function conDiagnostico(texto, diagnostico) {
  const d = (diagnostico ?? "").trim();
  if (!d) return texto;
  const t = (texto ?? "").trimEnd();
  return t ? `${t}\nDiagnóstico: ${d}` : `Diagnóstico: ${d}`;
}

// Suma días a una fecha "AAAA-MM-DD" (en UTC, sin horario de verano).
export function sumarDias(iso, dias) {
  const f = new Date(`${iso}T00:00:00Z`);
  f.setUTCDate(f.getUTCDate() + dias);
  return f.toISOString().slice(0, 10);
}

// Fin de la incapacidad = inicio + días − 1 (como la base), o null si falta algo o es inválido.
export function finIncapacidad(inicio, dias) {
  const n = Number(dias);
  if (!inicio || !Number.isInteger(n) || n < 1 || n > 90) return null;
  return sumarDias(inicio, n - 1);
}

// Error del formulario de constancia o incapacidad, o null. acciones: { inicioMinimo, inicioMaximo } de la API.
export function errorDeConstancia({ tipo, texto, diasReposo, fechaInicio }, acciones) {
  const t = (texto ?? "").trim();
  if (t.length > MAXIMO_TEXTO_CLINICO) return `El texto no puede tener más de ${MAXIMO_TEXTO_CLINICO} caracteres.`;
  if (tipo === "CONSTANCIA") return t ? null : "Escriba el texto de la constancia.";
  const d = String(diasReposo ?? "").trim();
  if (!/^\d+$/.test(d) || Number(d) < 1 || Number(d) > 90) return "Los días de reposo deben ser de 1 a 90.";
  if (!fechaInicio) return "Indique la fecha de inicio.";
  if (fechaInicio < acciones.inicioMinimo || fechaInicio > acciones.inicioMaximo)
    return "La fecha de inicio va desde la fecha de la atención hasta 7 días después.";
  return null;
}

// Formulario → ConstanciaCrearRequest.
export const constanciaParaEnviar = (atencionId, { tipo, texto, diasReposo, fechaInicio }) =>
  tipo === "INCAPACIDAD"
    ? { atencionId, tipo, texto: (texto ?? "").trim() || null, diasReposo: Number(diasReposo), fechaInicio }
    : { atencionId, tipo, texto: (texto ?? "").trim() };

// Detalle corto de una constancia: "3 días de reposo, del 07/12/2026 al 09/12/2026" o el inicio del texto.
export function resumenConstancia(c) {
  if (c.tipo === "INCAPACIDAD")
    return `${c.diasReposo} ${c.diasReposo === 1 ? "día" : "días"} de reposo, del ${fechaHora(c.fechaInicio).slice(0, 10)} al ${fechaHora(c.fechaFin).slice(0, 10)}`;
  const t = c.texto ?? "";
  return t.length > 120 ? `${t.slice(0, 120)}…` : t;
}

// ---------- CLI-04 Adjuntos ----------

export const TAMANO_MAXIMO_ADJUNTO = 10 * 1024 * 1024;
const EXTENSIONES = /\.(pdf|jpe?g|png)$/i;

// Aviso previo; la API reconoce el tipo por el contenido, no por el nombre.
export function errorDeAdjunto(archivo) {
  if (!archivo) return "Elija el archivo.";
  if (!EXTENSIONES.test(archivo.name)) return "El archivo debe ser PDF, JPG o PNG.";
  if (archivo.size === 0) return "El archivo está vacío.";
  if (archivo.size > TAMANO_MAXIMO_ADJUNTO) return "El archivo no puede pesar más de 10 MB.";
  return null;
}

export function tamanoLegible(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// Tipo legible de un adjunto (los únicos que se aceptan).
const TIPOS_ARCHIVO = { "application/pdf": "PDF", "image/jpeg": "JPG", "image/png": "PNG" };
export const tipoDeArchivo = (mime) => TIPOS_ARCHIVO[mime] ?? mime;

// ---------- CLI-05 · ELIMINAR ----------

// Igual que cfg.fn_texto_clave en la base: sin mayúsculas, sin tildes y con espacios simples.
export const textoClave = (texto) =>
  (texto ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "") // marcas de tilde que deja NFD
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export const nombreCompleto = (paciente) => `${paciente.nombres} ${paciente.apellidos}`;

// ¿Lo escrito confirma el nombre completo del paciente? (la base lo vuelve a comprobar)
export const confirmaNombre = (escrito, paciente) => textoClave(escrito) !== "" && textoClave(escrito) === textoClave(nombreCompleto(paciente));

// Resumen de lo borrado: "2 atenciones, 1 receta y 3 adjuntos".
export function resumenEliminado(r) {
  const partes = [
    [r.antecedentes, "antecedente", "antecedentes"],
    [r.atenciones, "atención", "atenciones"],
    [r.recetas, "receta", "recetas"],
    [r.notas, "nota aclaratoria", "notas aclaratorias"],
    [r.constancias, "constancia", "constancias"],
    [r.adjuntos, "adjunto", "adjuntos"],
  ]
    .filter(([n]) => n > 0)
    .map(([n, uno, varios]) => `${n} ${n === 1 ? uno : varios}`);
  if (partes.length === 0) return "No había registros clínicos";
  return partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;
}

// ---------- Fechas ----------

// "2026-12-07T09:30:00" → "07/12/2026 09:30"
export function fechaHora(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a} ${iso.slice(11, 16)}`;
}

// NOTA (su referencia es la atención) y CONSTANCIA (constancias e incapacidades) llegan desde la Fase 9A.
// FACTURA y RECIBO (Fase 6B) solo llegan a quien tiene FAC-03 · VER; CONSUMO (insumos de EGR-02, Fase 7), a
// quien tiene EGR-02 · VER.
export const TIPOS_HISTORIAL = {
  ATENCION: { texto: "Atención", tipo: "info" },
  RECETA: { texto: "Receta", tipo: "neutra" },
  NOTA: { texto: "Nota aclaratoria", tipo: "neutra" },
  CONSTANCIA: { texto: "Constancia", tipo: "info" },
  FACTURA: { texto: "Factura", tipo: "exito" },
  RECIBO: { texto: "Recibo", tipo: "exito" },
  CONSUMO: { texto: "Insumos", tipo: "aviso" },
};

// Detalle de un evento del historial: en las facturas y los recibos, el total, los pagos y, si el usuario
// trabaja con varias sucursales, dónde se emitió; en los insumos (CONSUMO), el valor al costo, los artículos
// con sus cantidades y la sucursal.
export function detalleDeEvento(e, { conSucursal = false } = {}) {
  if (e.monto === null || e.monto === undefined) return e.detalle ?? null;
  const etiqueta = e.tipo === "CONSUMO" ? "Valor al costo" : "Total";
  const total = `${etiqueta} L ${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(e.monto))}`;
  return [total, e.detalle, conSucursal && e.sucursal].filter(Boolean).join(" · ");
}

// ---------- Impresiones ----------

export const PAPELES = [
  { codigo: "carta", nombre: "Carta", tamano: "letter" },
  { codigo: "media", nombre: "Media carta", tamano: "5.5in 8.5in" },
];

// Ruta de una impresión (pestaña nueva, fuera del layout).
export const rutaImpresion = (tipo, id, consulta) =>
  `/imprimir/${tipo}/${id}${consulta ? `?${new URLSearchParams(consulta)}` : ""}`;

// Abre la impresión en otra pestaña. Sin noopener: el navegador copia la sesión (sessionStorage).
export function abrirImpresion(tipo, id, consulta) {
  window.open(rutaImpresion(tipo, id, consulta), "_blank");
}
