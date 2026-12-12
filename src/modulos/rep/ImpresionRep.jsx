import { Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { reportes } from "../../services/rep.js";
import { Encabezado } from "../cli/Impresion.jsx";
import { ContadorCuerpo, EgresosCuerpo, HistorialCuerpo, IngresosCuerpo, RecibosCuerpo, UtilidadCuerpo } from "./Cuerpos.jsx";
import { ConsumoCuerpo, ExistenciasCuerpo, MasMovidosCuerpo, MovimientosCuerpo } from "./CuerposInventario.jsx";
import { filtrosAplicados, parametrosDeImpresion, TITULOS } from "./rep.js";
import "../cli/Impresion.css";
import "../inv/Inv.css";
import "./Rep.css";

// Cada reporte se pide una vez. REP-06 va por POST: su impresión queda en la bitácora.
const PEDIR = {
  "REP-01": (p) => reportes.ingresosImpresion(p),
  "REP-02": (p) => reportes.egresosImpresion(p),
  "REP-03": (p) => reportes.utilidadImpresion(p),
  "REP-04": (p) => reportes.contadorImpresion(p),
  "REP-05": (p) => reportes.recibosImpresion(p),
  "REP-06": ({ pacienteId, ...p }) => reportes.historialImpresion(pacienteId, p),
  "REP-07": (p) => reportes.existenciasImpresion(p),
  "REP-08": (p) => reportes.movimientosImpresion(p),
  "REP-09": (p) => reportes.consumoImpresion(p),
  "REP-10": (p) => reportes.masMovidosImpresion(p),
};

const CUERPOS = {
  "REP-01": IngresosCuerpo,
  "REP-02": EgresosCuerpo,
  "REP-03": UtilidadCuerpo,
  "REP-04": ContadorCuerpo,
  "REP-05": RecibosCuerpo,
  "REP-06": HistorialCuerpo,
  "REP-07": ExistenciasCuerpo,
  "REP-08": MovimientosCuerpo,
  "REP-09": ConsumoCuerpo,
  "REP-10": MasMovidosCuerpo,
};

// Impresión de REP-01 a REP-10 en carta, pestaña propia fuera del layout: encabezado del consultorio (logo y
// colores; dirección y teléfono de la sucursal del filtro) y los filtros aplicados.
export default function ImpresionRep() {
  const { codigo } = useParams();
  const [busqueda] = useSearchParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const pedido = useRef(false);
  const pedir = PEDIR[codigo];
  const Cuerpo = CUERPOS[codigo];

  useEffect(() => {
    // StrictMode monta dos veces en desarrollo: una sola entrada en la bitácora
    if (pedido.current || !pedir) return;
    pedido.current = true;
    pedir(parametrosDeImpresion(busqueda.toString()))
      .then((d) => {
        setDatos(d);
        document.title = TITULOS[codigo];
      })
      .catch(setError);
  }, [pedir, codigo, busqueda]);

  const extra = { categoria: busqueda.get("categoria"), proveedor: busqueda.get("proveedor") };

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
        <article className="imp-hoja rep-imp">
          <Encabezado e={datos.encabezado} titulo={TITULOS[codigo]} />
          <dl className="rep-imp-filtros">
            {filtrosAplicados(codigo, datos.reporte, extra).map(([etiqueta, valor]) => (
              <div key={etiqueta} className="rep-imp-filtro">
                <dt>{etiqueta}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
          <Cuerpo r={datos.reporte} impresion />
        </article>
      )}
    </div>
  );
}
