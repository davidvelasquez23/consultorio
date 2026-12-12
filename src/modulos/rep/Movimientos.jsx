import { Search, X } from "lucide-react";
import { useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { reportes } from "../../services/rep.js";
import { BotonImprimir, FiltroSucursal } from "./Comunes.jsx";
import { MovimientosCuerpo } from "./CuerposInventario.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, errorDeRango, nombreArticulo, parametrosDeSucursal, rangoDelMes, TIPOS_MOVIMIENTO } from "./rep.js";

import "../inv/Inv.css";

const P = "REP-08";

// REP-08 Movimientos de inventario: por fecha, tipo y artículo. Resumen por tipo y el detalle cronológico (tope de
// 200 en pantalla; la impresión trae hasta 5,000).
export default function Movimientos() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.movimientos);
  const [filtros, setFiltros] = useState(null);
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const base = useBase(reporte.setError, (b) => {
    const f = { ...rangoDelMes(b.hoy), tipo: "", articulo: null, sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  function buscar() {
    reporte.setError(null);
    reportes.articulos(texto.trim()).then(setEncontrados).catch(reporte.setError);
  }

  function elegir(a) {
    setEncontrados(null);
    setTexto("");
    setFiltros({ ...filtros, articulo: a });
  }

  return (
    <Pagina>
      <Tarjeta>
        {filtros ? (
          <>
            <form
              className="filtros"
              onSubmit={(e) => {
                e.preventDefault();
                const error = errorDeRango(filtros.desde, filtros.hasta);
                if (error) reporte.setError({ message: error });
                else reporte.ejecutar(parametros(filtros));
              }}
            >
              <FiltroSucursal id="rm-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
                alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
              <Campo id="rm-desde" etiqueta="Desde">
                <input id="rm-desde" type="date" value={filtros.desde} max={base.hoy} onChange={cambiar("desde")} />
              </Campo>
              <Campo id="rm-hasta" etiqueta="Hasta">
                <input id="rm-hasta" type="date" value={filtros.hasta} max={base.hoy} onChange={cambiar("hasta")} />
              </Campo>
              <Campo id="rm-tipo" etiqueta="Tipo">
                <select id="rm-tipo" value={filtros.tipo} onChange={cambiar("tipo")}>
                  <option value="">Todos</option>
                  {Object.entries(TIPOS_MOVIMIENTO).map(([codigo, t]) => (
                    <option key={codigo} value={codigo}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              {filtros.articulo && (
                <div className="rep-articulo-elegido">
                  <span className="suave">Artículo:</span> <strong>{nombreArticulo(filtros.articulo)}</strong>
                  <Boton icono={X} onClick={() => setFiltros({ ...filtros, articulo: null })}>
                    Quitar
                  </Boton>
                </div>
              )}
              <div className="filtros-acciones">
                <Boton type="submit" icono={Search}>
                  Consultar
                </Boton>
                {puede(P, "IMPRIMIR") && (
                  <BotonImprimir disabled={!reporte.datos} onClick={() => abrirImpresion(P, reporte.parametros)} />
                )}
              </div>
            </form>
            <div className="inv-buscar">
              <Campo id="rm-articulo" etiqueta="Filtrar por artículo">
                <input
                  id="rm-articulo"
                  value={texto}
                  maxLength={100}
                  placeholder="Código, nombre o presentación"
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      buscar();
                    }
                  }}
                />
              </Campo>
              <Boton icono={Search} onClick={buscar}>
                Buscar
              </Boton>
            </div>
            {encontrados && (
              <div className="inv-resultados" role="list">
                {encontrados.items.length === 0 && <p className="suave">No hay artículos con ese texto.</p>}
                {encontrados.items.map((x) => (
                  <button key={x.articuloId} type="button" role="listitem" className="inv-resultado" onClick={() => elegir(x)}>
                    <span>{nombreArticulo(x)}</span>
                    {!x.activo && <span className="etiqueta etiqueta-neutra">Inactivo</span>}
                  </button>
                ))}
                {encontrados.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
              </div>
            )}
          </>
        ) : (
          <div className="cargando">Cargando…</div>
        )}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {reporte.datos && (
        <Tarjeta titulo="Movimientos de inventario" subtitulo={reporte.datos.sucursal.nombre}>
          <MovimientosCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return {
    ...parametrosDeSucursal(f.sucursal),
    desde: f.desde,
    hasta: f.hasta,
    tipo: f.tipo,
    articuloId: f.articulo?.articuloId,
  };
}
