import Alerta from "../../componentes/Alerta.jsx";
import { numeroRecibo } from "../cfg/cfg.js";
import { Cifras, Etiqueta, Seccion, TablaRep } from "./Comunes.jsx";
import {
  cantidad,
  ESTADOS,
  etiquetaGrupoEgreso,
  fecha,
  fechaHora,
  mesCorto,
  nombreOrigen,
  ORIGENES,
  textoCambio,
  textoSalto,
  valor,
} from "./rep.js";

// Cuerpo de cada reporte: el mismo en pantalla y en la impresión (impresion = true: tablas simples, sin topes
// de 200; la API manda hasta 5,000 filas).

const vacio = <span className="suave">—</span>;

// Con "Todas las sucursales" se muestra la sucursal de cada fila.
const todas = (r) => r.sucursal?.sucursalId == null;

export function AvisoTope({ listado, impresion, que }) {
  if (!listado.truncado) return null;
  const texto = impresion
    ? `Solo se imprimen los primeros ${cantidad(listado.limite)} ${que}; acorte el rango.`
    : `Mostrando ${cantidad(listado.items.length)} de ${cantidad(listado.totalFilas)} ${que}; acorte el rango o imprima el reporte.`;
  return impresion ? <p className="imp-suave">{texto}</p> : <Alerta tipo="aviso">{texto}</Alerta>;
}

// ---------- REP-01 Ingresos ----------

export function IngresosCuerpo({ r, impresion = false }) {
  const s = r.resumen;
  const a = r.agrupar;
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Ingresos", valor: valor(s.ingresos), nota: "Sin ISV ni anulados", destacada: true },
          { etiqueta: "Facturas", valor: valor(s.ingresosFacturas), nota: `${cantidad(s.facturas)} documentos` },
          { etiqueta: "Recibos internos", valor: valor(s.ingresosRecibos), nota: `${cantidad(s.recibos)} documentos` },
          { etiqueta: "ISV de facturas", valor: valor(s.isvFacturas) },
          { etiqueta: "ISV de recibos", valor: valor(s.isvRecibos), nota: "Aparte; no suma a los ingresos" },
          { etiqueta: "Cobrado (ISV incluido)", valor: valor(s.cobrado) },
          { etiqueta: "Anulados", valor: valor(r.anulados.total), nota: `${cantidad(r.anulados.cantidad)} documentos; no suman` },
        ]}
      />
      <Seccion impresion={impresion} titulo="Desglose de facturas">
        <Cifras
          items={[
            { etiqueta: "Exento", valor: valor(s.exento) },
            { etiqueta: "Gravado 15 %", valor: valor(s.gravado15) },
            { etiqueta: "Gravado 18 %", valor: valor(s.gravado18) },
          ]}
        />
      </Seccion>
      <Seccion impresion={impresion} titulo={`Detalle ${a === "SERVICIO" ? "por servicio o artículo" : ""}`.trim()}>
        <TablaRep impresion={impresion} etiqueta="Detalle de ingresos" hayFilas={r.grupos.length > 0} vacia="No hay ingresos en el período.">
          {a === "FORMA_PAGO" ? (
            <>
              <thead>
                <tr>
                  <th>Forma de pago</th>
                  <th className="numero">Documentos</th>
                  <th className="numero">Cobrado (ISV incluido)</th>
                </tr>
              </thead>
              <tbody>
                {r.grupos.map((g) => (
                  <tr key={g.clave}>
                    <td>{g.etiqueta}</td>
                    <td className="numero">{cantidad(g.documentos)}</td>
                    <td className="numero nowrap">{valor(g.cobrado)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={2}>Total</th>
                  <th className="numero nowrap">{valor(s.cobrado)}</th>
                </tr>
              </tfoot>
            </>
          ) : a === "SERVICIO" ? (
            <>
              <thead>
                <tr>
                  <th>Servicio o artículo</th>
                  <th>Tipo</th>
                  <th className="numero">Cantidad</th>
                  <th className="numero">Subtotal</th>
                  <th className="numero">Descuento</th>
                  <th className="numero">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {r.grupos.map((g) => (
                  <tr key={g.clave}>
                    <td>{g.etiqueta}</td>
                    <td>{g.tipo === "SERVICIO" ? "Servicio" : "Artículo"}</td>
                    <td className="numero">{cantidad(g.cantidad)}</td>
                    <td className="numero nowrap">{valor(g.subtotal)}</td>
                    <td className="numero nowrap">{valor(g.descuento)}</td>
                    <td className="numero nowrap">{valor(g.ingresos)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={5}>Total</th>
                  <th className="numero nowrap">{valor(s.ingresos)}</th>
                </tr>
              </tfoot>
            </>
          ) : (
            <>
              <thead>
                <tr>
                  <th>{a === "DIA" ? "Día" : a === "TIPO" ? "Tipo de documento" : "Médico"}</th>
                  <th className="numero">Documentos</th>
                  <th className="numero">Ingresos</th>
                  <th className="numero">ISV facturas</th>
                  <th className="numero">ISV recibos</th>
                  <th className="numero">Cobrado (ISV incluido)</th>
                </tr>
              </thead>
              <tbody>
                {r.grupos.map((g) => (
                  <tr key={g.clave}>
                    <td>{g.etiqueta}</td>
                    <td className="numero">{cantidad(g.documentos)}</td>
                    <td className="numero nowrap">{valor(g.ingresos)}</td>
                    <td className="numero nowrap">{valor(g.isvFacturas)}</td>
                    <td className="numero nowrap">{valor(g.isvRecibos)}</td>
                    <td className="numero nowrap">{valor(g.cobrado)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>Total</th>
                  <th className="numero">{cantidad(s.documentos)}</th>
                  <th className="numero nowrap">{valor(s.ingresos)}</th>
                  <th className="numero nowrap">{valor(s.isvFacturas)}</th>
                  <th className="numero nowrap">{valor(s.isvRecibos)}</th>
                  <th className="numero nowrap">{valor(s.cobrado)}</th>
                </tr>
              </tfoot>
            </>
          )}
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-02 Egresos ----------

export function EgresosCuerpo({ r, impresion = false }) {
  const d = r.detalle;
  const columna = { FECHA: "Fecha", CATEGORIA: "Categoría", PROVEEDOR: "Proveedor", ORIGEN: "Origen" }[r.agrupar];
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Total de egresos", valor: valor(r.resumen.total), nota: `${cantidad(r.resumen.cantidad)} vigentes`, destacada: true },
          ...r.resumen.porOrigen.map((o) => ({
            etiqueta: nombreOrigen(o.origen),
            valor: valor(o.total),
            nota: `${cantidad(o.cantidad)} egresos`,
          })),
        ]}
      />
      <Seccion impresion={impresion} titulo="Resumen">
        <TablaRep impresion={impresion} etiqueta="Egresos agrupados" hayFilas={r.grupos.length > 0} vacia="No hay egresos en el período.">
          <thead>
            <tr>
              <th>{columna}</th>
              <th className="numero">Egresos</th>
              <th className="numero">Total</th>
            </tr>
          </thead>
          <tbody>
            {r.grupos.map((g) => (
              <tr key={g.clave}>
                <td>{etiquetaGrupoEgreso(r.agrupar, g)}</td>
                <td className="numero">{cantidad(g.cantidad)}</td>
                <td className="numero nowrap">{valor(g.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>Total</th>
              <th className="numero">{cantidad(r.resumen.cantidad)}</th>
              <th className="numero nowrap">{valor(r.resumen.total)}</th>
            </tr>
          </tfoot>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Detalle">
        <AvisoTope listado={d} impresion={impresion} que="egresos" />
        <TablaRep impresion={impresion} etiqueta="Detalle de egresos" hayFilas={d.items.length > 0} vacia="No hay egresos en el período.">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Origen</th>
              <th>Categoría</th>
              <th>Descripción</th>
              <th>Proveedor · documento</th>
              {todas(r) && <th>Sucursal</th>}
              <th className="numero">Monto</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((e) => (
              <tr key={e.egresoId}>
                <td className="nowrap">{fecha(e.fecha)}</td>
                <td>{impresion ? nombreOrigen(e.origen) : <Etiqueta mapa={ORIGENES} codigo={e.origen} />}</td>
                <td>{e.categoria}</td>
                <td>
                  {e.descripcion}
                  {e.referencia && <div className="suave">{e.referencia}</div>}
                </td>
                <td>
                  {e.proveedor ?? vacio}
                  {e.numeroDocumento && <div className="suave">{e.numeroDocumento}</div>}
                </td>
                {todas(r) && <td>{e.sucursal}</td>}
                <td className="numero nowrap">{valor(e.monto)}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-03 Utilidad ----------

const FILAS_UTILIDAD = [
  ["ingresos", "Ingresos (sin ISV)"],
  ["gastosManuales", "− Gastos manuales"],
  ["compras", "− Compras"],
  ["utilidad", "= Utilidad"],
];

const FILAS_INFORMATIVAS = [
  ["consumoInterno", "Consumo interno"],
  ["insumosNoCobrados", "Insumos no cobrados"],
  ["consumoInsumos", "Consumo de insumos (total)"],
  ["isvFacturas", "ISV de facturas"],
  ["isvRecibos", "ISV de recibos"],
];

export function UtilidadCuerpo({ r, impresion = false }) {
  const t = r.total;
  const columnas = r.meses.length > 1 ? [...r.meses, { ...t, total: true }] : r.meses;
  const fila = ([campo, texto], fuerte) => (
    <tr key={campo} className={fuerte ? "rep-fila-fuerte" : ""}>
      <td>{texto}</td>
      {columnas.map((m) => (
        <td key={m.total ? "t" : `${m.anio}-${m.mes}`} className="numero nowrap">
          {valor(m[campo])}
        </td>
      ))}
    </tr>
  );
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Ingresos", valor: valor(t.ingresos), nota: "Sin ISV ni anulados" },
          { etiqueta: "Gastos manuales", valor: valor(t.gastosManuales) },
          { etiqueta: "Compras", valor: valor(t.compras) },
          { etiqueta: "Utilidad", valor: valor(t.utilidad), destacada: true },
        ]}
      />
      <Seccion impresion={impresion} titulo="Por mes">
        <TablaRep impresion={impresion} etiqueta="Utilidad por mes">
          <thead>
            <tr>
              <th>Concepto</th>
              {columnas.map((m) => (
                <th key={m.total ? "t" : `${m.anio}-${m.mes}`} className="numero nowrap">
                  {m.total ? "Total" : mesCorto(m.anio, m.mes)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FILAS_UTILIDAD.map((f) => fila(f, f[0] === "utilidad"))}
            <tr className="rep-fila-separador">
              <td colSpan={columnas.length + 1}>Informativo (no se resta de la utilidad)</td>
            </tr>
            {FILAS_INFORMATIVAS.map((f) => fila(f, false))}
          </tbody>
        </TablaRep>
      </Seccion>
      <p className={impresion ? "imp-suave" : "suave rep-nota"}>
        Utilidad = ingresos sin ISV − gastos manuales − compras. El consumo interno y los insumos entregados sin cobrar ya
        se pagaron con las compras: se muestran como dato, sin restarse otra vez.
      </p>
    </>
  );
}

// Foto de REP-03 de un mes (cierre de mes, CFG-05): las mismas filas, una columna por sucursal y el consolidado.
// foto = rep.fn_utilidad_mes_json: { anio, mes, consolidado, sucursales: [{ sucursalId, codigo, nombre, ... }] }.
export function UtilidadFotoCuerpo({ foto, impresion = false }) {
  const t = foto.consolidado;
  const columnas = [
    ...foto.sucursales.map((s) => ({ ...s, clave: `s${s.sucursalId}`, titulo: s.nombre })),
    { ...t, clave: "t", titulo: "Consolidado", total: true },
  ];
  const fila = ([campo, texto], fuerte) => (
    <tr key={campo} className={fuerte ? "rep-fila-fuerte" : ""}>
      <td>{texto}</td>
      {columnas.map((c) => (
        <td key={c.clave} className="numero nowrap">
          {valor(c[campo])}
        </td>
      ))}
    </tr>
  );
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Ingresos", valor: valor(t.ingresos), nota: "Sin ISV ni anulados" },
          { etiqueta: "Gastos manuales", valor: valor(t.gastosManuales) },
          { etiqueta: "Compras", valor: valor(t.compras) },
          { etiqueta: "Utilidad", valor: valor(t.utilidad), destacada: true },
        ]}
      />
      <Seccion impresion={impresion} titulo={`${mesCorto(foto.anio, foto.mes)} · por sucursal`}>
        <TablaRep impresion={impresion} etiqueta="Utilidad del mes por sucursal">
          <thead>
            <tr>
              <th>Concepto</th>
              {columnas.map((c) => (
                <th key={c.clave} className="numero nowrap">
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FILAS_UTILIDAD.map((f) => fila(f, f[0] === "utilidad"))}
            <tr className="rep-fila-separador">
              <td colSpan={columnas.length + 1}>Informativo (no se resta de la utilidad)</td>
            </tr>
            {FILAS_INFORMATIVAS.map((f) => fila(f, false))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-04 Contador ----------

export function ContadorCuerpo({ r, impresion = false }) {
  const t = r.totales;
  const saltos = r.cais.flatMap((c) => c.saltos.map((s) => ({ ...s, cai: c.cai })));
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Facturas emitidas", valor: cantidad(t.emitidas), nota: `${cantidad(t.vigentes)} vigentes · ${cantidad(t.anuladas)} anuladas` },
          { etiqueta: "Exento", valor: valor(t.exento) },
          { etiqueta: "Gravado 15 %", valor: valor(t.gravado15) },
          { etiqueta: "Gravado 18 %", valor: valor(t.gravado18) },
          { etiqueta: "ISV 15 %", valor: valor(t.isv15) },
          { etiqueta: "ISV 18 %", valor: valor(t.isv18) },
          { etiqueta: "Total", valor: valor(t.total), destacada: true },
        ]}
      />
      <Seccion impresion={impresion} titulo="Por CAI">
        <TablaRep impresion={impresion} etiqueta="Resumen por CAI" hayFilas={r.cais.length > 0} vacia="No hay facturas en el mes.">
          <thead>
            <tr>
              <th>CAI</th>
              <th>Rango autorizado</th>
              <th>Fecha límite</th>
              <th>Primer y último número</th>
              <th className="numero">Emitidas</th>
              <th className="numero">Anuladas</th>
              <th className="numero">Exento</th>
              <th className="numero">Gravado</th>
              <th className="numero">ISV</th>
              <th className="numero">Total</th>
              <th className="numero">Saltos</th>
            </tr>
          </thead>
          <tbody>
            {r.cais.map((c) => (
              <tr key={c.caiId}>
                <td className="rep-cai">
                  {c.cai}
                  {todas(r) && <div className="suave">{c.sucursal}</div>}
                </td>
                <td className="nowrap">
                  {c.rangoDesde}
                  <div className="suave">{c.rangoHasta}</div>
                </td>
                <td className="nowrap">{fecha(c.fechaLimite)}</td>
                <td className="nowrap">
                  {c.primerNumero}
                  <div className="suave">{c.ultimoNumero}</div>
                </td>
                <td className="numero">{cantidad(c.emitidas)}</td>
                <td className="numero">{cantidad(c.anuladas)}</td>
                <td className="numero nowrap">{valor(c.exento)}</td>
                <td className="numero nowrap">{valor(c.gravado15 + c.gravado18)}</td>
                <td className="numero nowrap">{valor(c.isv15 + c.isv18)}</td>
                <td className="numero nowrap">{valor(c.total)}</td>
                <td className="numero">{c.saltos.length}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Saltos en la numeración">
        {saltos.length === 0 ? (
          <p className={impresion ? "imp-suave" : "suave"}>Sin saltos: los números del mes son consecutivos.</p>
        ) : (
          <TablaRep impresion={impresion} etiqueta="Saltos">
            <thead>
              <tr>
                <th>CAI</th>
                <th>Números sin emitir</th>
              </tr>
            </thead>
            <tbody>
              {saltos.map((s) => (
                <tr key={`${s.cai}-${s.desde}`}>
                  <td className="rep-cai">{s.cai}</td>
                  <td>{textoSalto(s)}</td>
                </tr>
              ))}
            </tbody>
          </TablaRep>
        )}
      </Seccion>
      <Seccion impresion={impresion} titulo="Facturas del mes (las anuladas en cero)">
        <TablaRep impresion={impresion} etiqueta="Facturas del mes" hayFilas={r.facturas.length > 0} vacia="No hay facturas en el mes.">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Número</th>
              <th>Cliente</th>
              <th className="numero">Exento</th>
              <th className="numero">Gravado 15 %</th>
              <th className="numero">Gravado 18 %</th>
              <th className="numero">ISV 15 %</th>
              <th className="numero">ISV 18 %</th>
              <th className="numero">Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {r.facturas.map((d) => (
              <tr key={d.documentoId} className={d.estado === "ANULADO" ? "rep-anulado" : ""}>
                <td className="nowrap">{fechaHora(d.fecha)}</td>
                <td className="nowrap">{d.numeroDocumento}</td>
                <td>
                  {d.clienteNombre}
                  {d.clienteRtn && <div className="suave">RTN {d.clienteRtn}</div>}
                </td>
                <td className="numero nowrap">{valor(d.exento)}</td>
                <td className="numero nowrap">{valor(d.gravado15)}</td>
                <td className="numero nowrap">{valor(d.gravado18)}</td>
                <td className="numero nowrap">{valor(d.isv15)}</td>
                <td className="numero nowrap">{valor(d.isv18)}</td>
                <td className="numero nowrap">{valor(d.total)}</td>
                <td>
                  {impresion ? ESTADOS[d.estado]?.texto ?? d.estado : <Etiqueta mapa={ESTADOS} codigo={d.estado} />}
                  {d.motivoAnulacion && <div className="suave">{d.motivoAnulacion}</div>}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>Total</th>
              <th className="numero nowrap">{valor(t.exento)}</th>
              <th className="numero nowrap">{valor(t.gravado15)}</th>
              <th className="numero nowrap">{valor(t.gravado18)}</th>
              <th className="numero nowrap">{valor(t.isv15)}</th>
              <th className="numero nowrap">{valor(t.isv18)}</th>
              <th className="numero nowrap">{valor(t.total)}</th>
              <th />
            </tr>
          </tfoot>
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-05 Recibos ----------

export function RecibosCuerpo({ r, impresion = false }) {
  const t = r.totales;
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Recibos emitidos", valor: cantidad(t.emitidos), nota: `${cantidad(t.vigentes)} vigentes · ${cantidad(t.anulados)} anulados` },
          { etiqueta: "Ingresos", valor: valor(t.ingresos), destacada: true },
          { etiqueta: "ISV", valor: valor(t.isv), nota: "Aparte; no suma a los ingresos" },
          { etiqueta: "Total cobrado", valor: valor(t.total) },
        ]}
      />
      <Seccion impresion={impresion} titulo="Por tipo de recibo">
        <TablaRep impresion={impresion} etiqueta="Recibos por tipo" hayFilas={r.tipos.length > 0} vacia="No hay recibos en el mes.">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Primer y último número</th>
              <th className="numero">Emitidos</th>
              <th className="numero">Anulados</th>
              <th className="numero">Ingresos</th>
              <th className="numero">ISV</th>
              <th className="numero">Total</th>
              <th>Saltos</th>
            </tr>
          </thead>
          <tbody>
            {r.tipos.map((x) => (
              <tr key={x.tipoDocumentoId}>
                <td>{x.nombre}</td>
                <td className="nowrap">
                  {x.primerNumero}
                  <div className="suave">{x.ultimoNumero}</div>
                </td>
                <td className="numero">{cantidad(x.emitidos)}</td>
                <td className="numero">{cantidad(x.anulados)}</td>
                <td className="numero nowrap">{valor(x.ingresos)}</td>
                <td className="numero nowrap">{valor(x.isv)}</td>
                <td className="numero nowrap">{valor(x.total)}</td>
                <td>
                  {x.saltos.length === 0
                    ? "Sin saltos"
                    : x.saltos.map((s) => (
                        <div key={s.desde} className="rep-salto">
                          {textoSalto({ ...s, desde: numeroRecibo(x.prefijo, s.desde), hasta: numeroRecibo(x.prefijo, s.hasta) })}
                          <div className={s.coincideCambio ? "rep-salto-cambio" : "suave"}>
                            {s.coincideCambio ? textoCambio(s.cambio) : "Sin cambio de correlativo que lo explique."}
                          </div>
                        </div>
                      ))}
                </td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Recibos del mes">
        <TablaRep impresion={impresion} etiqueta="Recibos del mes" hayFilas={r.recibos.length > 0} vacia="No hay recibos en el mes.">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Número</th>
              <th>Cliente</th>
              {todas(r) && <th>Sucursal</th>}
              <th className="numero">Ingresos</th>
              <th className="numero">ISV</th>
              <th className="numero">Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {r.recibos.map((d) => (
              <tr key={d.documentoId} className={d.estado === "ANULADO" ? "rep-anulado" : ""}>
                <td className="nowrap">{fechaHora(d.fecha)}</td>
                <td className="nowrap">{d.numeroDocumento}</td>
                <td>{d.clienteNombre}</td>
                {todas(r) && <td>{d.sucursal}</td>}
                <td className="numero nowrap">{valor(d.ingresos)}</td>
                <td className="numero nowrap">{valor(d.isv)}</td>
                <td className="numero nowrap">{valor(d.total)}</td>
                <td>
                  {impresion ? ESTADOS[d.estado]?.texto ?? d.estado : <Etiqueta mapa={ESTADOS} codigo={d.estado} />}
                  {d.motivoAnulacion && <div className="suave">{d.motivoAnulacion}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-06 Historial financiero ----------

export function HistorialCuerpo({ r, impresion = false }) {
  const t = r.totales;
  const p = r.paciente;
  return (
    <>
      <dl className={impresion ? "imp-datos" : "rep-datos"}>
        <dt>Paciente</dt>
        <dd>{p.nombre}</dd>
        {p.identificacion && (
          <>
            <dt>Identificación</dt>
            <dd>{p.identificacion}</dd>
          </>
        )}
        {p.rtn && (
          <>
            <dt>RTN</dt>
            <dd>{p.rtn}</dd>
          </>
        )}
      </dl>
      <Cifras
        items={[
          { etiqueta: "Total pagado", valor: valor(t.total), nota: `${cantidad(t.documentos)} documentos vigentes`, destacada: true },
          { etiqueta: "Facturas", valor: valor(t.facturas) },
          { etiqueta: "Recibos internos", valor: valor(t.recibos) },
          { etiqueta: "Anulados", valor: cantidad(t.anulados), nota: "No suman" },
          ...t.pagos.map((x) => ({ etiqueta: x.formaPago, valor: valor(x.monto) })),
          { etiqueta: "Insumos de consumo interno", valor: valor(t.insumos), nota: "Al costo; no se cobraron" },
        ]}
      />
      <Seccion impresion={impresion} titulo="Facturas y recibos">
        <AvisoTope listado={r.documentos} impresion={impresion} que="documentos" />
        <TablaRep
          impresion={impresion}
          etiqueta="Facturas y recibos del paciente"
          hayFilas={r.documentos.items.length > 0}
          vacia="No hay facturas ni recibos en el período."
        >
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Documento</th>
              <th>Médico</th>
              {todas(r) && <th>Sucursal</th>}
              <th>Pagos</th>
              <th className="numero">Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {r.documentos.items.map((d) => (
              <tr key={d.documentoId} className={d.estado === "ANULADO" ? "rep-anulado" : ""}>
                <td className="nowrap">{fechaHora(d.fecha)}</td>
                <td className="nowrap">
                  {d.numeroDocumento}
                  <div className="suave">{d.tipo === "FACTURA" ? "Factura" : "Recibo interno"}</div>
                </td>
                <td>{d.medico ?? vacio}</td>
                {todas(r) && <td>{d.sucursal}</td>}
                <td>
                  {d.pagos.length === 0
                    ? vacio
                    : d.pagos.map((x, i) => (
                        <div key={i} className="nowrap">
                          {x.formaPago}: {valor(x.monto)}
                        </div>
                      ))}
                </td>
                <td className="numero nowrap">{valor(d.total)}</td>
                <td>
                  {impresion ? ESTADOS[d.estado]?.texto ?? d.estado : <Etiqueta mapa={ESTADOS} codigo={d.estado} />}
                  {d.motivoAnulacion && <div className="suave">{d.motivoAnulacion}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Insumos de consumo interno">
        <AvisoTope listado={r.consumos} impresion={impresion} que="consumos" />
        <TablaRep
          impresion={impresion}
          etiqueta="Consumos del paciente"
          hayFilas={r.consumos.items.length > 0}
          vacia="No hay consumos internos en el período."
        >
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Artículos</th>
              {todas(r) && <th>Sucursal</th>}
              <th className="numero">Valor al costo</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {r.consumos.items.map((c) => (
              <tr key={c.consumoId} className={c.estado === "ANULADO" ? "rep-anulado" : ""}>
                <td className="nowrap">{fecha(c.fecha)}</td>
                <td>
                  {c.lineas.map((l, i) => (
                    <div key={i}>
                      {cantidad(l.cantidad)} × {l.articulo}
                    </div>
                  ))}
                </td>
                {todas(r) && <td>{c.sucursal}</td>}
                <td className="numero nowrap">{valor(c.total)}</td>
                <td>
                  {impresion ? ESTADOS[c.estado]?.texto ?? c.estado : <Etiqueta mapa={ESTADOS} codigo={c.estado} />}
                  {c.motivoAnulacion && <div className="suave">{c.motivoAnulacion}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}

