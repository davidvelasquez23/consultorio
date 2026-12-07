import { Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { muestraSelectorSucursal } from "../../seguridad/sucursales.js";
import { ajustes, kardex } from "../../services/inv.js";
import { obtenerSesion } from "../../services/sesion.js";
import { fechaCorta } from "../cfg/cfg.js";
import { Encabezado } from "../cli/Impresion.jsx";
import { cantidad, cantidadConSigno, costo, fechaHora, numeroAjuste, TIPOS_MOVIMIENTO, valor } from "./inv.js";
import "../cli/Impresion.css";
import "./Inv.css";

// Cada impresión se pide una vez (POST: queda en la bitácora con el permiso IMPRIMIR de su pantalla).
const PEDIR = {
  ajuste: (id) => ajustes.imprimir(id),
  kardex: (id, p) => kardex.imprimir({ articuloId: id, desde: p.get("desde"), hasta: p.get("hasta") }),
};

const TITULOS = { ajuste: "Ajuste de inventario", kardex: "Kárdex" };

// Impresiones de INV-03 (ajuste) e INV-04 (kárdex), en carta. Pestaña propia, fuera del layout. La
// sucursal se muestra solo cuando el usuario trabaja con varias (con una, la interfaz no cambia).
export default function ImpresionInv() {
  const { tipo, id } = useParams();
  const [params] = useSearchParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const pedido = useRef(false);
  const pedir = PEDIR[tipo];
  const conSucursal = muestraSelectorSucursal(obtenerSesion()?.usuario);

  useEffect(() => {
    // StrictMode monta dos veces en desarrollo: una sola entrada en la bitácora
    if (pedido.current || !pedir) return;
    pedido.current = true;
    pedir(Number(id), params)
      .then((d) => {
        setDatos(d);
        document.title = tipo === "ajuste" ? `Ajuste ${numeroAjuste(d.ajuste.numero)}` : `Kárdex · ${d.articulo.nombre}`;
      })
      .catch(setError);
  }, [pedir, tipo, id, params]);

  return (
    <div className="imp imp-carta">
      <style>{"@page { size: letter; margin: 12mm; }"}</style>
      <div className="imp-barra">
        <Boton variante="primario" icono={Printer} disabled={!datos} onClick={() => window.print()}>
          Imprimir
        </Boton>
        <Boton icono={X} onClick={() => window.close()}>
          Cerrar
        </Boton>
      </div>

      {!pedir && <MensajeError error={{ message: "La impresión no existe." }} />}
      {error && <MensajeError error={error} />}
      {pedir && !datos && !error && <div className="cargando">Cargando…</div>}
      {datos && (
        <article className="imp-hoja">
          <Encabezado e={datos.encabezado} titulo={TITULOS[tipo]} />
          {conSucursal && datos.sucursal && (
            <p className="inv-imp-sucursal">
              <span className="imp-etiqueta">Sucursal</span> {datos.sucursal.nombre} ({datos.sucursal.codigo})
            </p>
          )}
          {tipo === "ajuste" ? <Ajuste a={datos.ajuste} /> : <KardexImpreso d={datos} />}
        </article>
      )}
    </div>
  );
}

function Ajuste({ a }) {
  return (
    <>
      <dl className="imp-datos">
        <dt>Número</dt>
        <dd>{numeroAjuste(a.numero)}</dd>
        <dt>Fecha</dt>
        <dd>{fechaHora(a.fecha)}</dd>
        <dt>Motivo</dt>
        <dd>{a.motivoNombre}</dd>
        <dt>Registró</dt>
        <dd>{a.usuario}</dd>
        {a.observacion && (
          <>
            <dt>Observación</dt>
            <dd>{a.observacion}</dd>
          </>
        )}
      </dl>
      <section className="imp-seccion">
        <table className="inv-imp-tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Artículo</th>
              <th className="numero">Cantidad</th>
              <th className="numero">Costo</th>
              <th className="numero">Valor</th>
              <th className="numero">Existencia</th>
            </tr>
          </thead>
          <tbody>
            {a.lineas.map((l) => (
              <tr key={l.orden}>
                <td>{l.codigo ?? ""}</td>
                <td>
                  {l.nombre}
                  {l.presentacion ? ` · ${l.presentacion}` : ""}
                </td>
                <td className="numero">{cantidadConSigno(l.cantidad)}</td>
                <td className="numero">{costo(l.costoUnitario)}</td>
                <td className="numero">{valor(l.valor)}</td>
                <td className="numero">{l.existenciaResultante ?? ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={4}>Total</th>
              <th className="numero">{valor(a.valor)}</th>
              <th />
            </tr>
          </tfoot>
        </table>
      </section>
      <div className="inv-imp-firmas">
        <div>Registró</div>
        <div>Revisó</div>
      </div>
    </>
  );
}

function KardexImpreso({ d }) {
  const a = d.articulo;
  return (
    <>
      <dl className="imp-datos">
        <dt>Artículo</dt>
        <dd>
          {a.codigo ? `${a.codigo} · ` : ""}
          {a.nombre}
          {a.presentacion ? ` · ${a.presentacion}` : ""}
        </dd>
        <dt>Período</dt>
        <dd>
          Del {fechaCorta(d.desde)} al {fechaCorta(d.hasta)}
        </dd>
        <dt>Costo promedio</dt>
        <dd>{costo(a.costoPromedio)}</dd>
      </dl>
      {d.truncado && <p className="imp-suave">Solo se imprimen los primeros 5,000 movimientos; acorte el rango.</p>}
      <section className="imp-seccion">
        <table className="inv-imp-tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Movimiento</th>
              <th>Documento</th>
              <th className="numero">Entrada</th>
              <th className="numero">Salida</th>
              <th className="numero">Existencia</th>
              <th className="numero">Costo</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5}>Existencia al inicio</td>
              <td className="numero">{cantidad(d.saldoInicial)}</td>
              <td />
            </tr>
            {d.movimientos.map((m, i) => (
              <tr key={i}>
                <td>{fechaHora(m.fecha)}</td>
                <td>{TIPOS_MOVIMIENTO[m.tipo] ?? m.tipo}</td>
                <td>{m.documento ?? ""}</td>
                <td className="numero">{m.entrada ? cantidad(m.entrada) : ""}</td>
                <td className="numero">{m.salida ? cantidad(m.salida) : ""}</td>
                <td className="numero">{cantidad(m.existencia)}</td>
                <td className="numero">{costo(m.costoUnitario)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={5}>Existencia al final</th>
              <th className="numero">{cantidad(d.saldoFinal)}</th>
              <th />
            </tr>
          </tfoot>
        </table>
      </section>
    </>
  );
}
