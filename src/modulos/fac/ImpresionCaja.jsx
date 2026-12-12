import { Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { caja as api } from "../../services/fac.js";
import { Encabezado } from "../cli/Impresion.jsx";
import { ESTADOS_SALIDA, TIPOS_SALIDA, tituloCuadre, totalesDelCuadre } from "./caja.js";
import { dinero, ESTADOS_DOCUMENTO, fechaHora, TIPOS_DOCUMENTO } from "./fac.js";
import "../cli/Impresion.css";
import "./Fac.css";

// FAC-05 Impresión de la caja, en carta: cuadre (caja cerrada) o corte parcial (abierta, "NO ES CIERRE").
// Cada documento (número, cliente, total, estado) y cada salida, con los totales al final. Se pide una vez:
// queda en la bitácora (StrictMode monta dos veces en desarrollo).
export default function ImpresionCaja() {
  const { id } = useParams();
  const [hoja, setHoja] = useState(null);
  const [error, setError] = useState(null);
  const pedido = useRef(false);

  useEffect(() => {
    if (pedido.current) return;
    pedido.current = true;
    api
      .imprimir(Number(id))
      .then((h) => {
        setHoja(h);
        document.title = `${tituloCuadre(h.corteParcial)} N.º ${h.caja.cajaSesionId}`;
      })
      .catch(setError);
  }, [id]);

  return (
    <div className="imp imp-carta">
      <style>{"@page { size: letter; margin: 12mm; }"}</style>
      <div className="imp-barra">
        <Boton variante="primario" icono={Printer} disabled={!hoja} onClick={() => window.print()}>
          Imprimir
        </Boton>
        <Boton icono={X} onClick={() => window.close()}>
          Cerrar
        </Boton>
      </div>
      {error && <MensajeError error={error} />}
      {!hoja && !error && <div className="cargando">Cargando…</div>}
      {hoja && <Cuadre h={hoja} />}
    </div>
  );
}

function Cuadre({ h }) {
  const c = h.caja;
  const t = totalesDelCuadre(c);
  const ef = c.efectivo;
  return (
    <article className="imp-hoja caja-imp">
      <Encabezado e={h.encabezado} titulo={`${tituloCuadre(h.corteParcial)} N.º ${c.cajaSesionId}`} />
      {h.corteParcial && <p className="caja-imp-marca">CORTE PARCIAL — NO ES CIERRE</p>}
      <dl className="imp-datos">
        <dt>Sucursal</dt>
        <dd>{c.sucursal}</dd>
        <dt>Usuario</dt>
        <dd>{c.usuarioNombre}</dd>
        <dt>Apertura</dt>
        <dd>
          {fechaHora(c.fechaApertura)} · fondo {dinero(c.montoApertura)}
        </dd>
        {c.estado === "CERRADA" ? (
          <>
            <dt>Cierre</dt>
            <dd>
              {fechaHora(c.fechaCierre)}
              {c.usuarioCierre && ` · ${c.usuarioCierre}`}
            </dd>
          </>
        ) : (
          <>
            <dt>Corte</dt>
            <dd>{fechaHora(h.impreso)}</dd>
          </>
        )}
        {c.observacionCierre && (
          <>
            <dt>Observación</dt>
            <dd>{c.observacionCierre}</dd>
          </>
        )}
      </dl>

      <section className="imp-seccion">
        <h2 className="caja-imp-titulo">Documentos</h2>
        <table className="caja-imp-tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Número</th>
              <th>Cliente</th>
              <th className="numero">Total</th>
              <th className="numero">Efectivo</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {c.documentos.length === 0 && (
              <tr>
                <td colSpan={6}>Sin documentos.</td>
              </tr>
            )}
            {c.documentos.map((d) => (
              <tr key={d.documentoId}>
                <td>{fechaHora(d.fecha)}</td>
                <td>
                  {TIPOS_DOCUMENTO[d.tipo]} {d.numeroDocumento}
                </td>
                <td>{d.clienteNombre}</td>
                <td className="numero">{dinero(d.total)}</td>
                <td className="numero">{dinero(d.efectivo)}</td>
                <td>{ESTADOS_DOCUMENTO[d.estado]?.texto ?? d.estado}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>
                Vigentes: {t.documentos}
                {t.anulados > 0 && ` · anulados: ${t.anulados}`}
              </th>
              <th className="numero">{dinero(t.total)}</th>
              <th className="numero">{dinero(t.efectivo)}</th>
              <th />
            </tr>
          </tfoot>
        </table>
      </section>

      <section className="imp-seccion">
        <h2 className="caja-imp-titulo">Salidas</h2>
        <table className="caja-imp-tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Concepto</th>
              <th className="numero">Monto</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {c.salidas.length === 0 && (
              <tr>
                <td colSpan={5}>Sin salidas.</td>
              </tr>
            )}
            {c.salidas.map((s) => (
              <tr key={s.cajaSalidaId}>
                <td>{fechaHora(s.fecha)}</td>
                <td>{TIPOS_SALIDA[s.tipo] ?? s.tipo}</td>
                <td>
                  {s.concepto}
                  {s.documento && ` (${s.documento})`}
                </td>
                <td className="numero">{dinero(s.monto)}</td>
                <td>{ESTADOS_SALIDA[s.estado]?.texto ?? s.estado}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>Vigentes: {t.salidas}</th>
              <th className="numero">{dinero(t.montoSalidas)}</th>
              <th />
            </tr>
          </tfoot>
        </table>
      </section>

      <section className="imp-seccion">
        <h2 className="caja-imp-titulo">Totales</h2>
        <table className="caja-imp-tabla caja-imp-totales">
          <tbody>
            <tr>
              <td>Fondo de apertura</td>
              <td className="numero">{dinero(ef.apertura)}</td>
            </tr>
            <tr>
              <td>+ Cobrado en efectivo</td>
              <td className="numero">{dinero(ef.cobrado)}</td>
            </tr>
            <tr>
              <td>− Salidas</td>
              <td className="numero">{dinero(ef.salidas)}</td>
            </tr>
            <tr>
              <th>Efectivo esperado</th>
              <th className="numero">{dinero(ef.esperado)}</th>
            </tr>
          </tbody>
        </table>
        <table className="caja-imp-tabla">
          <thead>
            <tr>
              <th>Forma de pago</th>
              <th className="numero">Esperado</th>
              {c.estado === "CERRADA" && <th className="numero">Contado</th>}
              {c.estado === "CERRADA" && <th className="numero">Diferencia</th>}
            </tr>
          </thead>
          <tbody>
            {c.formas.map((f) => (
              <tr key={f.formaPagoId}>
                <td>{f.formaPago}</td>
                <td className="numero">{dinero(f.esperado)}</td>
                {c.estado === "CERRADA" && <td className="numero">{dinero(f.contado)}</td>}
                {c.estado === "CERRADA" && <td className="numero">{dinero(f.diferencia)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {(c.sinCaja ?? []).length > 0 && (
        <section className="imp-seccion">
          <h2 className="caja-imp-titulo">Documentos emitidos sin caja mientras la caja estuvo abierta</h2>
          <ul>
            {c.sinCaja.map((d) => (
              <li key={d.documentoId}>
                {TIPOS_DOCUMENTO[d.tipo]} {d.numeroDocumento} · {d.sucursal} · {d.clienteNombre} · {dinero(d.total)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="caja-imp-firmas">
        <div>Entregó</div>
        <div>Recibió</div>
      </div>
    </article>
  );
}
