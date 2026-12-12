import { FileSpreadsheet, Search } from "lucide-react";
import { useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { reportes } from "../../services/rep.js";
import { BotonImprimir, FiltroMes, FiltroSucursal } from "./Comunes.jsx";
import { ContadorCuerpo } from "./Cuerpos.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, errorDePeriodo, mesDe, nombreExcel, parametrosDeSucursal } from "./rep.js";

const P = "REP-04";

// Guarda el Excel con su nombre (la descarga va por la API, con el token).
function guardar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// REP-04 Reporte para el contador: facturas SAR del mes por CAI (rango, primer y último número, emitidas y anuladas,
// montos), los saltos de numeración y las facturas con las anuladas en cero. Impresión y Excel (exigen IMPRIMIR).
export default function Contador() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.contador);
  const [filtros, setFiltros] = useState(null);
  const [descargando, setDescargando] = useState(false);
  const base = useBase(reporte.setError, (b) => {
    const f = { ...mesDe(b.hoy), sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });

  async function excel() {
    const p = reporte.parametros;
    setDescargando(true);
    reporte.setError(null);
    try {
      guardar(await reportes.contadorExcel(p), nombreExcel(p.anio, p.mes));
    } catch (err) {
      reporte.setError(err);
    } finally {
      setDescargando(false);
    }
  }

  return (
    <Pagina>
      <Tarjeta>
        {filtros ? (
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              const error = errorDePeriodo(filtros.anio, filtros.mes);
              if (error) reporte.setError({ message: error });
              else reporte.ejecutar(parametros(filtros));
            }}
          >
            <FiltroSucursal id="rc-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <FiltroMes id="rc" anio={filtros.anio} mes={filtros.mes} alCambiar={(m) => setFiltros({ ...filtros, ...m })} />
            <div className="filtros-acciones">
              <Boton type="submit" icono={Search}>
                Consultar
              </Boton>
              {puede(P, "IMPRIMIR") && (
                <>
                  <BotonImprimir disabled={!reporte.datos} onClick={() => abrirImpresion(P, reporte.parametros)} />
                  <Boton icono={FileSpreadsheet} disabled={!reporte.datos || descargando} onClick={excel}>
                    {descargando ? "Generando…" : "Excel"}
                  </Boton>
                </>
              )}
            </div>
          </form>
        ) : (
          <div className="cargando">Cargando…</div>
        )}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {reporte.datos && (
        <Tarjeta titulo="Facturas SAR del mes" subtitulo={reporte.datos.sucursal.nombre}>
          <ContadorCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), anio: f.anio, mes: f.mes };
}
