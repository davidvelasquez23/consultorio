import { Search } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { avisoReporteEnVivo } from "../cfg/cierre.js";
import { reportes } from "../../services/rep.js";
import { BotonImprimir, FiltroSucursal } from "./Comunes.jsx";
import { UtilidadCuerpo } from "./Cuerpos.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, errorDeMeses, inicioDeMes, parametrosDeSucursal } from "./rep.js";

const P = "REP-03";

// REP-03 Utilidad por mes: ingresos sin ISV − gastos manuales − compras. El consumo interno y los insumos no
// cobrados se muestran como dato. Es la misma consulta que guarda la foto del cierre de mes (CFG-05). Se calcula en
// vivo: si el rango toca un mes cerrado, se avisa que su foto oficial está en CFG-05.
export default function Utilidad() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.utilidad);
  const [filtros, setFiltros] = useState(null);
  const base = useBase(reporte.setError, (b) => {
    const mes = b.hoy.slice(0, 7);
    const f = { desde: `${mes.slice(0, 4)}-01`, hasta: mes, sucursal: "" };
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
              const error = errorDeMeses(filtros.desde, filtros.hasta);
              if (error) reporte.setError({ message: error });
              else reporte.ejecutar(parametros(filtros));
            }}
          >
            <FiltroSucursal id="ru-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="ru-desde" etiqueta="Desde el mes">
              <input id="ru-desde" type="month" value={filtros.desde} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="ru-hasta" etiqueta="Hasta el mes">
              <input id="ru-hasta" type="month" value={filtros.hasta} onChange={cambiar("hasta")} />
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

      {reporte.datos && avisoReporteEnVivo(reporte.parametros?.desde, base?.ultimoMesCerrado) && (
        <Alerta tipo="info">{avisoReporteEnVivo(reporte.parametros.desde, base.ultimoMesCerrado)}</Alerta>
      )}

      {reporte.datos && (
        <Tarjeta titulo="Utilidad" subtitulo={reporte.datos.sucursal.nombre}>
          <UtilidadCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), desde: inicioDeMes(f.desde), hasta: inicioDeMes(f.hasta) };
}
