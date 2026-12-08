// Facturación (Fase 6A): funciones puras (se prueban en fac.test.js). La base vuelve a calcular y validar
// todo: aquí solo la vista previa y los avisos antes de enviar.

export const FACTURA = "FACTURA";
export const RECIBO = "RECIBO";

export const MAX_LINEAS = 100;
export const MAX_CANTIDAD = 9999;

const DINERO = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dinero = (n) => `L ${DINERO.format(Number(n ?? 0))}`;
// Sin el símbolo, para las columnas de la hoja matricial.
export const monto = (n) => DINERO.format(Number(n ?? 0));

// Redondeo a centavos, mitad hacia arriba (como Math.Round(…, AwayFromZero) y round() de PostgreSQL).
// Se trabaja en centavos enteros para no arrastrar errores de coma flotante.
const aCentavos = (x) => {
  const n = Number(x);
  return Math.sign(n) * Math.round(Math.abs(n) * 100 + 1e-7);
};
export const redondear = (x) => aCentavos(x) / 100;

// "2026-12-07T10:15:00" → "07/12/2026 10:15" (hora de Honduras, sin convertir de zona).
export function fechaHora(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return iso.length > 10 ? `${d}/${m}/${a} ${iso.slice(11, 16)}` : `${d}/${m}/${a}`;
}

// ---------- Montos y cantidades escritos ----------

export const limpiarCantidad = (texto) => String(texto ?? "").replace(/\D/g, "").slice(0, 4);

export function aCantidad(texto) {
  const t = String(texto ?? "").trim();
  return /^\d{1,4}$/.test(t) ? Number(t) : null;
}

export function limpiarMonto(texto) {
  const t = String(texto ?? "").replace(/[^\d.]/g, "");
  const [entero, ...resto] = t.split(".");
  return resto.length ? `${entero.slice(0, 9)}.${resto.join("").slice(0, 2)}` : entero.slice(0, 9);
}

// "" → 0 (descuento vacío); texto inválido → null.
export function aMonto(texto, vacio = 0) {
  const t = String(texto ?? "").trim();
  if (t === "") return vacio;
  return /^\d{1,9}(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

// ---------- Líneas ----------

let siguienteClave = 0;

// Una línea a partir de un ítem de la búsqueda (GET /api/fac/items).
export const lineaDeItem = (item, noCobrado = false) => ({
  clave: ++siguienteClave,
  tipo: item.tipo,
  itemId: item.itemId,
  nombre: item.nombre,
  presentacion: item.presentacion ?? null,
  precio: Number(item.precio),
  impuestoCodigo: item.impuestoCodigo,
  controlaInventario: Boolean(item.controlaInventario),
  existencia: item.existencia ?? null,
  cantidad: "1",
  descuento: "",
  noCobrado: item.tipo === "ARTICULO" && noCobrado,
});

const mismoItem = (a, b) => a.tipo === b.tipo && a.itemId === b.itemId && a.noCobrado === b.noCobrado;

// Agrega el ítem; si ya está (con la misma marca de no cobrado), suma 1 a la cantidad.
export function agregarItem(lineas, item, noCobrado = false) {
  const nueva = lineaDeItem(item, noCobrado);
  const i = lineas.findIndex((l) => mismoItem(l, nueva));
  if (i < 0) return [...lineas, nueva];
  return lineas.map((l, j) => {
    if (j !== i) return l;
    const n = aCantidad(l.cantidad);
    return { ...l, cantidad: String(n === null ? 1 : Math.min(n + 1, MAX_CANTIDAD)) };
  });
}

export const subtotalDeLinea = (l) => {
  const n = aCantidad(l.cantidad);
  return n === null ? null : redondear(n * l.precio);
};

// Importe de la línea (subtotal − descuento); la no cobrada no suma.
export function importeDeLinea(l) {
  if (l.noCobrado) return 0;
  const s = subtotalDeLinea(l);
  const d = aMonto(l.descuento);
  return s === null || d === null ? null : redondear(s - d);
}

// Unidades pedidas por artículo con control de inventario (cobradas + no cobradas), igual que la base.
export function faltantes(lineas) {
  const pedidas = new Map();
  for (const l of lineas) {
    if (l.tipo !== "ARTICULO" || !l.controlaInventario) continue;
    const n = aCantidad(l.cantidad) ?? 0;
    const p = pedidas.get(l.itemId) ?? { nombre: l.nombre, existencia: l.existencia ?? 0, cantidad: 0 };
    p.cantidad += n;
    pedidas.set(l.itemId, p);
  }
  return [...pedidas.values()].filter((p) => p.cantidad > p.existencia);
}

// ---------- Totales (mismo modelo que CalculoReferencia del backend) ----------
// Descuento por línea antes del ISV; un redondeo del ISV por tasa (provisional, pendiente con el
// contador); sin ISV (recibo con RECIBO_CALCULA_ISV = NO) todo es exento.
export function calcularTotales(lineas, { calculaIsv = true, porcentaje15 = 15, porcentaje18 = 18 } = {}) {
  let sub = 0;
  let desc = 0;
  let ex = 0;
  let g15 = 0;
  let g18 = 0;
  for (const l of lineas) {
    if (l.noCobrado) continue;
    const s = subtotalDeLinea(l);
    const d = aMonto(l.descuento);
    if (s === null || d === null) continue;
    const cs = aCentavos(s);
    const cd = aCentavos(d);
    sub += cs;
    desc += cd;
    const importe = cs - cd;
    if (!calculaIsv || l.impuestoCodigo === "EXENTO") ex += importe;
    else if (l.impuestoCodigo === "ISV15") g15 += importe;
    else g18 += importe;
  }
  const i15 = aCentavos((g15 / 100) * (porcentaje15 / 100));
  const i18 = aCentavos((g18 / 100) * (porcentaje18 / 100));
  const c = (x) => x / 100;
  return {
    subtotal: c(sub),
    descuento: c(desc),
    exento: c(ex),
    gravado15: c(g15),
    gravado18: c(g18),
    isv15: c(i15),
    isv18: c(i18),
    total: c(ex + g15 + g18 + i15 + i18),
  };
}

// Porcentajes vigentes (de las opciones: impuestos ISV15 e ISV18).
export function porcentajes(impuestos) {
  const p = (codigo, def) => Number(impuestos?.find((i) => i.codigo === codigo)?.porcentaje ?? def);
  return { porcentaje15: p("ISV15", 15), porcentaje18: p("ISV18", 18) };
}

// ---------- Pagos ----------

let siguientePago = 0;
export const pagoNuevo = (formaPagoId = "", montoInicial = "") => ({ clave: ++siguientePago, formaPagoId, monto: montoInicial });

export const sumaDePagos = (pagos) =>
  pagos.reduce((s, p) => s + aCentavos(aMonto(p.monto, null) ?? 0), 0) / 100;

// ---------- Validación antes de enviar (la base valida lo mismo) ----------

export function erroresDeDocumento({ tipo, clienteNombre, clienteRtn }, lineas, pagos, totales) {
  const errores = [];
  const general = (mensaje, campo = null) => errores.push({ indice: null, campo, mensaje });
  if (tipo !== FACTURA && tipo !== RECIBO) general("Elija si emite una factura o un recibo interno.", "tipo");
  if (!String(clienteNombre ?? "").trim()) general("Escriba el nombre del cliente.", "cliente");
  const rtn = String(clienteRtn ?? "").trim();
  if (rtn && !/^\d{14}$/.test(rtn)) general("El RTN del cliente debe tener 14 dígitos, sin guiones.", "rtn");

  if (lineas.length === 0) general("Agregue al menos un servicio o artículo.");
  if (lineas.length > MAX_LINEAS) general(`El documento admite hasta ${MAX_LINEAS} líneas.`);
  lineas.forEach((l, i) => {
    const n = aCantidad(l.cantidad);
    const d = aMonto(l.descuento);
    if (n === null || n < 1 || n > MAX_CANTIDAD)
      errores.push({ indice: i, mensaje: `La cantidad es un entero de 1 a ${MAX_CANTIDAD}.` });
    else if (d === null) errores.push({ indice: i, mensaje: "El descuento es un monto con hasta 2 decimales." });
    else if (l.noCobrado && d > 0) errores.push({ indice: i, mensaje: "Una línea no cobrada no lleva descuento." });
    else if (d > subtotalDeLinea(l)) errores.push({ indice: i, mensaje: "El descuento no puede ser mayor que el subtotal de la línea." });
  });
  if (lineas.length > 0 && totales.total <= 0) general("El total debe ser mayor que 0.");

  const formas = new Set();
  pagos.forEach((p, i) => {
    const m = aMonto(p.monto, null);
    if (!p.formaPagoId) errores.push({ indice: null, pago: i, mensaje: "Elija la forma de pago." });
    else if (formas.has(String(p.formaPagoId)))
      errores.push({ indice: null, pago: i, mensaje: "Cada forma de pago va una sola vez." });
    if (m === null || m <= 0) errores.push({ indice: null, pago: i, mensaje: "El monto del pago debe ser mayor que 0." });
    formas.add(String(p.formaPagoId));
  });
  if (pagos.length === 0) general("Indique al menos un pago.", "pagos");
  else if (totales.total > 0 && aCentavos(sumaDePagos(pagos)) !== aCentavos(totales.total))
    general(`Los pagos (${dinero(sumaDePagos(pagos))}) deben sumar exactamente el total (${dinero(totales.total)}).`, "pagos");
  return errores;
}

// Cuerpo de POST /api/fac/documentos.
export function documentoParaEnviar({ tipo, paciente, clienteNombre, clienteRtn, medicoId, atencionId }, lineas, pagos, confirmarSinStock = false) {
  return {
    tipo,
    pacienteId: paciente?.pacienteId ?? null,
    clienteNombre: String(clienteNombre).trim(),
    clienteRtn: String(clienteRtn ?? "").trim() || null,
    medicoId: medicoId ? Number(medicoId) : null,
    atencionId: atencionId ?? null,
    lineas: lineas.map((l) => ({
      servicioId: l.tipo === "SERVICIO" ? l.itemId : null,
      articuloId: l.tipo === "ARTICULO" ? l.itemId : null,
      cantidad: aCantidad(l.cantidad),
      descuento: aMonto(l.descuento) ?? 0,
      noCobrado: Boolean(l.noCobrado),
    })),
    pagos: pagos.map((p) => ({ formaPagoId: Number(p.formaPagoId), monto: aMonto(p.monto, null) })),
    confirmarSinStock,
  };
}

// ---------- CAI ----------

export const ESTADOS_CAI = {
  ACTIVO: { texto: "Activo", tipo: "exito" },
  POR_VENCER: { texto: "Por vencer", tipo: "aviso" },
  POR_AGOTARSE: { texto: "Por agotarse", tipo: "aviso" },
  VENCIDO: { texto: "Vencido", tipo: "error" },
  AGOTADO: { texto: "Agotado", tipo: "error" },
};

// Tipos de documento que el usuario puede emitir con lo que dice la API.
export function tiposDisponibles(opciones) {
  const tipos = [];
  if (opciones?.cai?.permiteFacturar) tipos.push(FACTURA);
  if (opciones?.puedeRecibo) tipos.push(RECIBO);
  return tipos;
}

// ---------- Hoja matricial ----------

// Hoja de la emisión (FAC-01): en el formato de FORMATO_FACTURA, original o copia.
export const rutaHoja = (id, copia = false) => `/imprimir/fac/${id}${copia ? "?copia=1" : ""}`;
// Reimpresión desde FAC-03: siempre COPIA, en el formato elegido; queda en la bitácora.
export const rutaReimpresion = (id, formato) => `/imprimir/fac/${id}/copia?formato=${formato}`;

export const ANCHO = 80;

// Ajusta un texto a un ancho fijo de columnas.
export const columna = (texto, ancho, derecha = false) => {
  const t = String(texto ?? "");
  if (t.length > ancho) return t.slice(0, ancho);
  return derecha ? t.padStart(ancho) : t.padEnd(ancho);
};

// Parte un texto en renglones de hasta `ancho` columnas, por palabras.
export function envolver(texto, ancho = ANCHO) {
  const renglones = [];
  for (const parrafo of String(texto ?? "").split(/\r?\n/)) {
    let actual = "";
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      for (let p = palabra; p.length; ) {
        const pedazo = p.slice(0, ancho);
        p = p.slice(ancho);
        if (!actual) actual = pedazo;
        else if (actual.length + 1 + pedazo.length <= ancho) actual += ` ${pedazo}`;
        else {
          renglones.push(actual);
          actual = pedazo;
        }
      }
    }
    renglones.push(actual);
  }
  return renglones;
}

// Dos textos en un renglón: uno a la izquierda y otro a la derecha.
const extremos = (izq, der, ancho = ANCHO) => {
  const d = String(der ?? "");
  return `${columna(izq, Math.max(0, ancho - d.length - 1))} ${d}`.slice(0, ancho).trimEnd();
};
const centrado = (t, ancho = ANCHO) => {
  const s = String(t ?? "").slice(0, ancho);
  return `${" ".repeat(Math.floor((ancho - s.length) / 2))}${s}`;
};
const raya = (c = "-") => c.repeat(ANCHO);

// Columnas del detalle: 5 + 1 + 31 + 1 + 10 + 1 + 10 + 1 + 9 + 1 + 10 = 80.
const detalle = (cant, desc, precio, subtotal, descuento, importe) =>
  [columna(cant, 5, true), columna(desc, 31), columna(precio, 10, true), columna(subtotal, 10, true),
    columna(descuento, 9, true), columna(importe, 10, true)].join(" ");

const totalRenglon = (etiqueta, valor) => `${columna(etiqueta, 66, true)} ${columna(monto(valor), 13, true)}`;

// Totales de la hoja, iguales en matricial y en carta: la factura lleva el desglose fiscal; el recibo, solo el
// total (Fase 6A). El último es el total.
export function totalesDeHoja(h) {
  const t = h.totales;
  const filas = [];
  if (h.documento.tipo === FACTURA) {
    filas.push({ etiqueta: "Subtotal", valor: t.subtotal });
    filas.push({ etiqueta: "Descuento", valor: t.descuento });
    filas.push({ etiqueta: "Importe exento", valor: t.exento });
    filas.push({ etiqueta: `Importe gravado ${Number(t.porcentaje15)} %`, valor: t.gravado15 });
    filas.push({ etiqueta: `Importe gravado ${Number(t.porcentaje18)} %`, valor: t.gravado18 });
    filas.push({ etiqueta: `ISV ${Number(t.porcentaje15)} %`, valor: t.isv15 });
    filas.push({ etiqueta: `ISV ${Number(t.porcentaje18)} %`, valor: t.isv18 });
  }
  filas.push({ etiqueta: "Total", valor: t.total, total: true });
  return filas;
}

// Marca de un documento anulado (en las dos hojas): título, motivo y quién lo anuló. Vacía si está vigente.
export function lineasDeAnulacion(h) {
  const a = h.anulacion;
  if (!a) return [];
  return ["*** ANULADO ***", `Motivo: ${a.motivo}`, `Anuló: ${[a.usuario, fechaHora(a.fecha)].filter(Boolean).join(" · ")}`];
}

// "Son: …" y "Pago: …" (las dos hojas).
export const textoEnLetras = (h) => `Son: ${h.totales.totalEnLetras ?? ""}`;
export const textoDePagos = (h) => (h.pagos ?? []).map((p) => `${p.formaPago} ${monto(p.monto)}`).join(" · ");

// La hoja matricial (FAC-02) como renglones de texto de 80 columnas, sin colores. El logo (si viene)
// se dibuja aparte, arriba. copia: "COPIA" en lugar de "ORIGINAL".
export function renglonesDeHoja(h, copia = false) {
  const d = h.documento;
  const r = [];
  const esFactura = d.tipo === FACTURA;

  r.push(centrado(h.consultorio.nombre));
  if (h.consultorio.rtn) r.push(centrado(`RTN ${h.consultorio.rtn}`));
  r.push(centrado(h.sucursal.nombre));
  if (h.sucursal.direccion) envolver(h.sucursal.direccion).forEach((x) => r.push(centrado(x)));
  const contacto = [h.sucursal.telefono && `Tel. ${h.sucursal.telefono}`, h.consultorio.correo].filter(Boolean).join(" · ");
  if (contacto) r.push(centrado(contacto));
  r.push(raya("="));
  r.push(extremos(String(d.tipoNombre ?? (esFactura ? "Factura" : "Recibo")).toUpperCase(), copia ? "COPIA" : "ORIGINAL"));
  r.push(extremos(`No. ${d.numero}`, `Fecha: ${fechaHora(d.fecha)}`));
  const anulado = lineasDeAnulacion(h);
  if (anulado.length) {
    r.push(raya("*"));
    r.push(centrado(anulado[0]));
    anulado.slice(1).forEach((x) => envolver(x).forEach((y) => r.push(y)));
    r.push(raya("*"));
  }
  if (h.cai) {
    r.push(`CAI: ${h.cai.cai}`);
    r.push(`Rango autorizado: ${h.cai.rangoDesde} al ${h.cai.rangoHasta}`);
    r.push(`Fecha límite de emisión: ${fechaHora(h.cai.fechaLimite)}`);
  }
  r.push(raya());
  r.push(d.clienteRtn ? extremos(`Cliente: ${d.clienteNombre}`, `RTN: ${d.clienteRtn}`) : `Cliente: ${d.clienteNombre}`.slice(0, ANCHO));
  if (d.medico) r.push(`Médico: ${d.medico}`.slice(0, ANCHO));
  r.push(raya());
  r.push(detalle("Cant.", "Descripción", "Precio", "Subtotal", "Descuento", "Importe"));
  r.push(raya());
  for (const l of h.lineas) {
    const desc = `${l.descripcion}${l.noCobrado ? " (sin cargo)" : ""}`;
    const pedazos = envolver(desc, 31);
    r.push(detalle(l.cantidad, pedazos[0], monto(l.precio), monto(l.subtotal), monto(l.descuento), monto(l.importe)));
    pedazos.slice(1).forEach((p) => r.push(detalle("", p, "", "", "", "")));
  }
  r.push(raya());
  for (const x of totalesDeHoja(h)) r.push(totalRenglon(x.total ? "TOTAL L" : x.etiqueta, x.valor));
  r.push("");
  envolver(textoEnLetras(h)).forEach((x) => r.push(x));
  const pagos = textoDePagos(h);
  if (pagos) envolver(`Pago: ${pagos}`).forEach((x) => r.push(x));
  if (d.usuario) r.push(`Emitió: ${d.usuario}`.slice(0, ANCHO));
  if (h.leyenda) {
    r.push(raya());
    envolver(h.leyenda).forEach((x) => r.push(centrado(x)));
  }
  return r.map((x) => x.trimEnd());
}

// ---------- FAC-03 Consulta y FAC-04 Anulación (Fase 6B) ----------

export const ESTADOS_DOCUMENTO = {
  VIGENTE: { texto: "Vigente", tipo: "exito" },
  ANULADO: { texto: "Anulado", tipo: "error" },
};

export const TIPOS_DOCUMENTO = { FACTURA: "Factura", RECIBO: "Recibo" };

// Papel de la hoja carta (FORMATO_FACTURA = CARTA o reimpresión en carta).
export const PAPELES = [
  { codigo: "carta", nombre: "Carta", tamano: "letter" },
  { codigo: "media", nombre: "Media carta", tamano: "5.5in 8.5in" },
];

export const FORMATOS = [
  { codigo: "MATRICIAL", nombre: "Matricial" },
  { codigo: "CARTA", nombre: "Carta" },
];

export const nombreDocumento = (tipo, numero) => `${TIPOS_DOCUMENTO[tipo] ?? tipo} ${numero}`;

// Filtros de FAC-03: por omisión, el mes en curso (hoy de la API).
export const filtrosIniciales = (hoy) => ({
  numero: "",
  desde: hoy ? `${hoy.slice(0, 8)}01` : "",
  hasta: hoy ?? "",
  cliente: "",
  estado: "",
  tipo: "",
});

export const rangoInvalido = (f) => Boolean(f.desde && f.hasta && f.hasta < f.desde);

// FAC-04: se puede anular si está vigente y la base no da un impedimento (mes de emisión, mes cerrado).
export const puedeAnularse = (d) => Boolean(d) && d.estado === "VIGENTE" && !d.impedimentoAnulacion;
