import { Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { facturacion } from "../../services/fac.js";
import { renglonesDeHoja } from "./fac.js";
import "./Fac.css";

// FAC-02 Hoja matricial del documento recién emitido: carta, 80 columnas, monoespaciada y sin colores.
// ?copia=1 imprime "COPIA". El logo de factura llega solo si MOSTRAR_LOGO_FACTURA = SI. La reimpresión
// posterior (siempre "COPIA", con bitácora) es de FAC-03, en la Fase 6B.
export default function ImpresionFac() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const copia = params.get("copia") === "1";
  const [hoja, setHoja] = useState(null);
  const [error, setError] = useState(null);
  const pedido = useRef(false);

  useEffect(() => {
    if (pedido.current) return;
    pedido.current = true;
    facturacion
      .hoja(Number(id))
      .then((h) => {
        setHoja(h);
        document.title = `${h.documento.tipo === "FACTURA" ? "Factura" : "Recibo"} ${h.documento.numero}`;
      })
      .catch(setError);
  }, [id]);

  return (
    <div className="fac-imp">
      <style>{"@page { size: letter; margin: 10mm; }"}</style>
      <div className="fac-imp-barra">
        <Boton variante="primario" icono={Printer} disabled={!hoja} onClick={() => window.print()}>
          Imprimir {copia ? "copia" : "original"}
        </Boton>
        <Boton icono={X} onClick={() => window.close()}>
          Cerrar
        </Boton>
      </div>
      {error && <MensajeError error={error} />}
      {!hoja && !error && <div className="cargando">Cargando…</div>}
      {hoja && (
        <article className="fac-hoja" aria-label="Hoja matricial">
          {hoja.consultorio.logo && (
            <img className="fac-hoja-logo" src={`data:${hoja.consultorio.logo.tipoMime};base64,${hoja.consultorio.logo.base64}`} alt="" />
          )}
          <pre className="fac-hoja-texto">{renglonesDeHoja(hoja, copia).join("\n")}</pre>
        </article>
      )}
    </div>
  );
}
