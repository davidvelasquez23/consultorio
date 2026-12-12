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
import { ConsumoCuerpo } from "./CuerposInventario.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, AGRUPAR_CONSUMO, errorDeRango, parametrosDeSucursal, rangoDelMes } from "./rep.js";

const P = "REP-09";

// REP-09 Consumo interno: solo los consumos de EGR-02 (las líneas no cobradas de facturas y recibos no entran),
// por artículo o por paciente, al costo guardado, con el detalle de líneas (tope de 200 en pantalla).
export default function ConsumoInterno() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.consumo);
  const [filtros, setFiltros] = useState(null);
  const base = useBase(reporte.setError, (b) => {
    const f = { ...rangoDelMes(b.hoy), agrupar: "ARTICULO", sucursal: "" };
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
            <FiltroSucursal id="rc-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="rc-desde" etiqueta="Desde">
              <input id="rc-desde" type="date" value={filtros.desde} max={base.hoy} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="rc-hasta" etiqueta="Hasta">
              <input id="rc-hasta" type="date" value={filtros.hasta} max={base.hoy} onChange={cambiar("hasta")} />
            </Campo>
            <Campo id="rc-agrupar" etiqueta="Agrupar">
              <select id="rc-agrupar" value={filtros.agrupar} onChange={cambiar("agrupar")}>
                {Object.entries(AGRUPAR_CONSUMO).map(([codigo, texto]) => (
                  <option key={codigo} value={codigo}>
                    {texto}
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
        <Tarjeta titulo="Consumo interno" subtitulo={reporte.datos.sucursal.nombre}>
          <ConsumoCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), desde: f.desde, hasta: f.hasta, agrupar: f.agrupar };
}
