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
import { useBase, useReporte } from "./ganchos.js";
import { IngresosCuerpo } from "./Cuerpos.jsx";
import { abrirImpresion, AGRUPAR_INGRESOS, errorDeRango, parametrosDeSucursal, rangoDelMes, TIPOS_DOCUMENTO } from "./rep.js";

const P = "REP-01";

// REP-01 Ingresos: facturas y recibos vigentes del rango (los anulados aparte), sin ISV. El ISV de los recibos se
// informa aparte y no suma a los ingresos. Agrupado por día, tipo, forma de pago (lo cobrado, ISV incluido), médico o
// servicio.
export default function Ingresos() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.ingresos);
  const [filtros, setFiltros] = useState(null);
  const base = useBase(reporte.setError, (b) => {
    const f = { ...rangoDelMes(b.hoy), tipo: "", agrupar: "DIA", sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });
  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  return (
    <Pagina>
      <Tarjeta>
        {filtros && (
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              const error = errorDeRango(filtros.desde, filtros.hasta);
              if (error) reporte.setError({ message: error });
              else reporte.ejecutar(parametros(filtros));
            }}
          >
            <FiltroSucursal id="ri-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="ri-desde" etiqueta="Desde">
              <input id="ri-desde" type="date" value={filtros.desde} max={base.hoy} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="ri-hasta" etiqueta="Hasta">
              <input id="ri-hasta" type="date" value={filtros.hasta} max={base.hoy} onChange={cambiar("hasta")} />
            </Campo>
            <Campo id="ri-tipo" etiqueta="Documentos">
              <select id="ri-tipo" value={filtros.tipo} onChange={cambiar("tipo")}>
                <option value="">Facturas y recibos</option>
                {Object.entries(TIPOS_DOCUMENTO).map(([codigo, texto]) => (
                  <option key={codigo} value={codigo}>
                    {texto}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="ri-agrupar" etiqueta="Agrupar">
              <select id="ri-agrupar" value={filtros.agrupar} onChange={cambiar("agrupar")}>
                {Object.entries(AGRUPAR_INGRESOS).map(([codigo, texto]) => (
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
        )}
        {!filtros && <div className="cargando">Cargando…</div>}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {reporte.datos && (
        <Tarjeta titulo="Ingresos" subtitulo={reporte.datos.sucursal.nombre}>
          <IngresosCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), desde: f.desde, hasta: f.hasta, tipo: f.tipo, agrupar: f.agrupar };
}
