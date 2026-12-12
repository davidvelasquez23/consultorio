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
import { HistorialCuerpo } from "./Cuerpos.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, errorDeRango, parametrosDeSucursal } from "./rep.js";

const P = "REP-06";

const pedir = ({ pacienteId, ...f }) => reportes.historial(pacienteId, f);

// REP-06 Historial financiero del paciente: sus facturas y recibos del rango (con los pagos), los anulados aparte y
// los insumos de consumo interno. La consulta no queda en la bitácora; la impresión sí (REP-06 · IMPRIMIR).
export default function Historial() {
  const { puede } = useSesion();
  const reporte = useReporte(pedir);
  const [filtros, setFiltros] = useState(null);
  const [paciente, setPaciente] = useState(null);
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const base = useBase(reporte.setError, (b) => setFiltros({ desde: `${b.hoy.slice(0, 4)}-01-01`, hasta: b.hoy, sucursal: "" }));
  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  function buscar() {
    reporte.setError(null);
    reportes.pacientes(texto).then(setEncontrados).catch(reporte.setError);
  }

  function consultar(p, f) {
    const error = errorDeRango(f.desde, f.hasta);
    if (error) reporte.setError({ message: error });
    else reporte.ejecutar(parametros(p, f));
  }

  return (
    <Pagina>
      <Tarjeta>
        <div className="rep-paciente">
          {paciente ? (
            <div className="rep-paciente-elegido">
              <span>
                <span className="suave">Paciente</span> <strong>{paciente.nombre}</strong>
              </span>
              <Boton
                tamano="chico"
                variante="fantasma"
                icono={X}
                onClick={() => {
                  setPaciente(null);
                  setEncontrados(null);
                }}
              >
                Cambiar
              </Boton>
            </div>
          ) : (
            <>
              <div className="rep-buscar">
                <Campo id="rh-texto" etiqueta="Paciente">
                  <input
                    id="rh-texto"
                    value={texto}
                    maxLength={100}
                    placeholder="Nombre o identificación"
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
                <div className="rep-resultados" role="list">
                  {encontrados.items.length === 0 && <p className="suave">No hay pacientes con ese texto.</p>}
                  {encontrados.items.map((p) => (
                    <button
                      key={p.pacienteId}
                      type="button"
                      role="listitem"
                      className="rep-resultado"
                      onClick={() => {
                        const elegido = { pacienteId: p.pacienteId, nombre: p.nombre };
                        setPaciente(elegido);
                        setEncontrados(null);
                        setTexto("");
                        if (filtros) consultar(elegido, filtros);
                      }}
                    >
                      <strong>{p.nombre}</strong>
                      {!p.activo && <span className="etiqueta etiqueta-neutra">Inactivo</span>}
                      {p.identificacion && <span className="suave nowrap">{p.identificacion}</span>}
                    </button>
                  ))}
                  {encontrados.truncado && (
                    <p className="suave">
                      Mostrando {encontrados.items.length} de {encontrados.totalFilas}; escriba más del nombre.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {filtros && paciente && (
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              consultar(paciente, filtros);
            }}
          >
            <FiltroSucursal id="rh-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="rh-desde" etiqueta="Desde">
              <input id="rh-desde" type="date" value={filtros.desde} max={base.hoy} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="rh-hasta" etiqueta="Hasta">
              <input id="rh-hasta" type="date" value={filtros.hasta} max={base.hoy} onChange={cambiar("hasta")} />
            </Campo>
            <div className="filtros-acciones">
              <Boton type="submit" icono={Search}>
                Consultar
              </Boton>
              {puede(P, "IMPRIMIR") && (
                <BotonImprimir
                  disabled={!reporte.datos}
                  onClick={() => {
                    const { pacienteId, ...f } = reporte.parametros;
                    abrirImpresion(P, { ...f, pacienteId });
                  }}
                />
              )}
            </div>
          </form>
        )}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {paciente && reporte.datos && (
        <Tarjeta titulo="Historial financiero" subtitulo={reporte.datos.sucursal.nombre}>
          <HistorialCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(p, f) {
  return { pacienteId: p.pacienteId, ...parametrosDeSucursal(f.sucursal), desde: f.desde, hasta: f.hasta };
}
