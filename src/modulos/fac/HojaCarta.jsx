import { fechaHora, lineasDeAnulacion, monto, textoDePagos, textoEnLetras, totalesDeHoja } from "./fac.js";

// Factura o recibo en carta o media carta (Fase 6B), con el estilo de las impresiones clínicas: logo (el de
// factura; si no hay, el del login) y colores del consultorio. Lleva los mismos datos fiscales que la hoja
// matricial: tipo y número, CAI, rango y fecha límite, cliente y RTN, desglose, total en letras, pagos, leyenda,
// ORIGINAL o COPIA y la marca ANULADO con el motivo. Las líneas no cobradas, con "(sin cargo)".
export default function HojaCarta({ hoja, copia }) {
  const { consultorio: c, sucursal: s, documento: d, cai } = hoja;
  const anulado = lineasDeAnulacion(hoja);
  const totales = totalesDeHoja(hoja);
  const total = totales[totales.length - 1];
  const pagos = textoDePagos(hoja);

  return (
    <article className="fac-carta" aria-label="Factura en carta">
      <header className="fac-carta-encabezado">
        {c.logo && <img className="fac-carta-logo" src={`data:${c.logo.tipoMime};base64,${c.logo.base64}`} alt="" />}
        <div className="fac-carta-emisor">
          <strong className="fac-carta-nombre">{c.nombre}</strong>
          {c.rtn && <span>RTN {c.rtn}</span>}
          <span>{s.nombre}</span>
          {s.direccion && <span>{s.direccion}</span>}
          {(s.telefono || c.correo) && <span>{[s.telefono && `Tel. ${s.telefono}`, c.correo].filter(Boolean).join(" · ")}</span>}
        </div>
        <div className="fac-carta-documento">
          <span className="fac-carta-tipo">{String(d.tipoNombre ?? d.tipo).toUpperCase()}</span>
          <strong className="fac-carta-numero">N.º {d.numero}</strong>
          <span>Fecha: {fechaHora(d.fecha)}</span>
          <span className="fac-carta-marca">{copia ? "COPIA" : "ORIGINAL"}</span>
        </div>
      </header>

      {anulado.length > 0 && (
        <section className="fac-carta-anulado" role="note">
          <strong>{anulado[0]}</strong>
          {anulado.slice(1).map((x) => (
            <span key={x}>{x}</span>
          ))}
        </section>
      )}

      {cai && (
        <dl className="fac-carta-cai">
          <dt>CAI</dt>
          <dd>{cai.cai}</dd>
          <dt>Rango autorizado</dt>
          <dd>
            {cai.rangoDesde} al {cai.rangoHasta}
          </dd>
          <dt>Fecha límite de emisión</dt>
          <dd>{fechaHora(cai.fechaLimite)}</dd>
        </dl>
      )}

      <dl className="fac-carta-cliente">
        <dt>Cliente</dt>
        <dd>{d.clienteNombre}</dd>
        {d.clienteRtn && (
          <>
            <dt>RTN</dt>
            <dd>{d.clienteRtn}</dd>
          </>
        )}
        {d.medico && (
          <>
            <dt>Médico</dt>
            <dd>{d.medico}</dd>
          </>
        )}
      </dl>

      <table className="fac-carta-lineas">
        <thead>
          <tr>
            <th className="numero">Cant.</th>
            <th>Descripción</th>
            <th className="numero">Precio</th>
            <th className="numero">Subtotal</th>
            <th className="numero">Descuento</th>
            <th className="numero">Importe</th>
          </tr>
        </thead>
        <tbody>
          {hoja.lineas.map((l) => (
            <tr key={l.orden}>
              <td className="numero">{l.cantidad}</td>
              <td>
                {l.descripcion}
                {l.noCobrado && <span className="fac-carta-suave"> (sin cargo)</span>}
              </td>
              <td className="numero">{monto(l.precio)}</td>
              <td className="numero">{monto(l.subtotal)}</td>
              <td className="numero">{monto(l.descuento)}</td>
              <td className="numero">{monto(l.importe)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="fac-carta-cierre">
        <div className="fac-carta-letras">
          <p>{textoEnLetras(hoja)}</p>
          {pagos && (
            <p>
              <span className="fac-carta-etiqueta">Forma de pago</span> {pagos}
            </p>
          )}
          {d.usuario && (
            <p className="fac-carta-suave">
              <span className="fac-carta-etiqueta">Emitió</span> {d.usuario}
            </p>
          )}
        </div>
        <table className="fac-carta-totales">
          <tbody>
            {totales.slice(0, -1).map((t) => (
              <tr key={t.etiqueta}>
                <th>{t.etiqueta}</th>
                <td className="numero">{monto(t.valor)}</td>
              </tr>
            ))}
            <tr className="fac-carta-total">
              <th>Total</th>
              <td className="numero">L {monto(total.valor)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {hoja.leyenda && <footer className="fac-carta-leyenda">{hoja.leyenda}</footer>}
    </article>
  );
}
