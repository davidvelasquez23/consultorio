import { Search } from "lucide-react";
import { useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { reportes } from "../../services/rep.js";
import { BotonImprimir, FiltroSucursal } from "./Comunes.jsx";
import { MasMovidosCuerpo } from "./CuerposInventario.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, errorDeRango, parametrosDeSucursal, rangoDelMes, TOP_POR_DEFECTO, TOPS } from "./rep.js";

const P = "REP-10";

// REP-10 Artículos más vendidos y consumidos: dos rankings del rango. Vendidos = líneas cobradas; consumidos =
// consumo interno + líneas no cobradas. De 10, 20 (por omisión) o 50 artículos.
export default function MasMovidos() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.masMovidos);
  const [filtros, setFiltros] = useState(null);
  const base = useBase(reporte.setError, (b) => {
    const f = { ...rangoDelMes(b.hoy), top: String(TOP_POR_DEFECTO), sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  return (
    <Pagina>
      <Tarjeta>
        {filtros ? (
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              const error = errorDeRango(filtros.desde, filtros.hasta);
              if (error) reporte.setError({ message: error });
              else reporte.ejecutar(parametros(filtros));
            }}
          >
            <FiltroSucursal id="rt-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="rt-desde" etiqueta="Desde">
              <input id="rt-desde" type="date" value={filtros.desde} max={base.hoy} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="rt-hasta" etiqueta="Hasta">
              <input id="rt-hasta" type="date" value={filtros.hasta} max={base.hoy} onChange={cambiar("hasta")} />
            </Campo>
            <Campo id="rt-top" etiqueta="Ranking">
              <select id="rt-top" value={filtros.top} onChange={cambiar("top")}>
                {TOPS.map((n) => (
                  <option key={n} value={n}>
                    Los {n} primeros
                  </option>
                ))}
              </select>
            </Campo>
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
        <Tarjeta titulo="Artículos más vendidos y consumidos" subtitulo={reporte.datos.sucursal.nombre}>
          <MasMovidosCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), desde: f.desde, hasta: f.hasta, top: f.top };
}
