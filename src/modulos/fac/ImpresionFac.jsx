import { Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { documentos, facturacion } from "../../services/fac.js";
import { PAPELES, renglonesDeHoja } from "./fac.js";
import HojaCarta from "./HojaCarta.jsx";
import "./Fac.css";

// FAC-02 Hoja del documento, en el formato que manda la API:
//   - MATRICIAL: carta, 80 columnas, monoespaciada y sin colores; el logo de factura solo con MOSTRAR_LOGO_FACTURA.
//   - CARTA: carta o media carta, con el logo y los colores del consultorio.
// Desde la emisión (/imprimir/fac/:id) el formato es el de FORMATO_FACTURA y ?copia=1 imprime "COPIA".
// Desde FAC-03 (reimpresion: /imprimir/fac/:id/copia?formato=…) siempre es "COPIA" y queda en la bitácora: la
// hoja se pide una sola vez (StrictMode monta dos veces en desarrollo).
export default function ImpresionFac({ reimpresion = false }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const copia = reimpresion || params.get("copia") === "1";
  const formato = params.get("formato");
  const [hoja, setHoja] = useState(null);
  const [error, setError] = useState(null);
  const [papel, setPapel] = useState("carta");
  const pedido = useRef(false);

  useEffect(() => {
    if (pedido.current) return;
    pedido.current = true;
    (reimpresion ? documentos.reimprimir(Number(id), formato) : facturacion.hoja(Number(id)))
      .then((h) => {
        setHoja(h);
        document.title = `${h.documento.tipo === "FACTURA" ? "Factura" : "Recibo"} ${h.documento.numero}`;
      })
      .catch(setError);
  }, [id, reimpresion, formato]);

  const esCarta = hoja?.formato === "CARTA";
  const tamano = esCarta ? PAPELES.find((p) => p.codigo === papel).tamano : "letter";

  return (
    <div className={esCarta ? `fac-imp fac-imp-carta fac-papel-${papel}` : "fac-imp"}>
      <style>{`@page { size: ${tamano}; margin: 10mm; }`}</style>
      <div className="fac-imp-barra">
        {esCarta && (
          <>
            <label htmlFor="fac-papel">Papel</label>
            <select id="fac-papel" value={papel} onChange={(e) => setPapel(e.target.value)}>
              {PAPELES.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </>
        )}
        <Boton variante="primario" icono={Printer} disabled={!hoja} onClick={() => window.print()}>
          Imprimir {copia ? "copia" : "original"}
        </Boton>
        <Boton icono={X} onClick={() => window.close()}>
          Cerrar
        </Boton>
      </div>
      {error && <MensajeError error={error} />}
      {!hoja && !error && <div className="cargando">Cargando…</div>}
      {hoja && esCarta && <HojaCarta hoja={hoja} copia={copia} />}
      {hoja && !esCarta && (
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
