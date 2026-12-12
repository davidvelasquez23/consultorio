import { Search } from "lucide-react";
import { useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { reportes } from "../../services/rep.js";
import { BotonImprimir, FiltroMes, FiltroSucursal } from "./Comunes.jsx";
import { RecibosCuerpo } from "./Cuerpos.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, errorDePeriodo, mesDe, parametrosDeSucursal } from "./rep.js";

const P = "REP-05";

// REP-05 Recibos internos del mes: por tipo, primer y último número, anulados, montos (el ISV aparte) y los saltos
// de la serie completa, indicando si coinciden con un cambio del correlativo en CFG-03.
export default function Recibos() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.recibos);
  const [filtros, setFiltros] = useState(null);
  const base = useBase(reporte.setError, (b) => {
    const f = { ...mesDe(b.hoy), sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });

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
            <FiltroSucursal id="rr-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <FiltroMes id="rr" anio={filtros.anio} mes={filtros.mes} alCambiar={(m) => setFiltros({ ...filtros, ...m })} />
            <div className="filtros-acciones">
              <Boton type="submit" icono={Search}>
                Consultar
              </Boton>
              {puede(P, "IMPRIMIR") && (
                <BotonImprimir disabled={!reporte.datos} onClick={() => abrirImpresion(P, reporte.parametros)} />
              )}
            </div>
          </form>
        ) : (
          <div className="cargando">Cargando…</div>
        )}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {reporte.datos && (
        <Tarjeta titulo="Recibos internos del mes" subtitulo={reporte.datos.sucursal.nombre}>
          <RecibosCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), anio: f.anio, mes: f.mes };
}
