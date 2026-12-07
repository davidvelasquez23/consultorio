import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from "lucide-react";
import { Fragment, useCallback, useEffect, useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { filtrosBitacora, listarBitacora } from "../../services/seg.js";
import { obtenerFechaSistema } from "../../services/sistema.js";

// Fecha y hora de Honduras que manda la API, sin convertir de zona.
const fechaHora = (s) => s.replace("T", " ");

// SEG-06 Bitácora: quién hizo qué, cuándo y desde qué IP, con el detalle antes y después.
// Paginada de 50 en 50 (F2-4). Por defecto, el día de hoy en Honduras.
export default function Bitacora() {
  const [opciones, setOpciones] = useState(null);
  const [filtros, setFiltros] = useState(null); // { desde, hasta, usuarioId, pantalla, accion }
  const [pagina, setPagina] = useState(null);
  const [abierta, setAbierta] = useState(null); // bitacoraId con el detalle visible
  const [error, setError] = useState(null);

  const buscar = useCallback((f, numero = 1) => {
    setError(null);
    setAbierta(null);
    return listarBitacora({ ...f, pagina: numero })
      .then(setPagina)
      .catch(setError);
  }, []);

  useEffect(() => {
    filtrosBitacora().then(setOpciones).catch(setError);
    obtenerFechaSistema()
      .then(({ hoy }) => {
        const f = { desde: hoy, hasta: hoy, usuarioId: "", pantalla: "", accion: "" };
        setFiltros(f);
        buscar(f);
      })
      .catch(setError);
  }, [buscar]);

  if (!filtros) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  return (
    <Pagina>
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <Campo id="b-desde" etiqueta="Desde">
            <input id="b-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </Campo>
          <Campo id="b-hasta" etiqueta="Hasta">
            <input id="b-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </Campo>
          <Campo id="b-usuario" etiqueta="Usuario">
            <select id="b-usuario" value={filtros.usuarioId} onChange={cambiar("usuarioId")}>
              <option value="">Todos</option>
              {opciones?.usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="b-pantalla" etiqueta="Pantalla">
            <select id="b-pantalla" value={filtros.pantalla} onChange={cambiar("pantalla")}>
              <option value="">Todas</option>
              {opciones?.pantallas.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.codigo} · {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="b-accion" etiqueta="Acción">
            <select id="b-accion" value={filtros.accion} onChange={cambiar("accion")}>
              <option value="">Todas</option>
              {opciones?.acciones.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <MensajeError error={error} />

      {pagina && (
        <Tarjeta
          titulo="Registros"
          subtitulo={`${pagina.totalFilas} ${pagina.totalFilas === 1 ? "registro" : "registros"}`}
          sinRelleno
        >
          <Tabla etiqueta="Bitácora" hayFilas={pagina.items.length > 0} vacia="No hay registros con esos filtros.">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Usuario</th>
                <th>Pantalla</th>
                <th>Acción</th>
                <th>Registro</th>
                <th>IP</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {pagina.items.map((b) => (
                <Fragment key={b.bitacoraId}>
                  <tr>
                    <td className="nowrap">{fechaHora(b.fecha)}</td>
                    <td>{b.nombreUsuario ?? <span className="suave">—</span>}</td>
                    <td className="nowrap">{b.pantalla ?? <span className="suave">—</span>}</td>
                    <td>
                      <span className="etiqueta etiqueta-neutra">{b.accion}</span>
                    </td>
                    <td className="nowrap">
                      {b.entidad ? `${b.entidad} ${b.entidadId ?? ""}` : <span className="suave">—</span>}
                    </td>
                    <td className="nowrap">{b.direccionIp ?? <span className="suave">—</span>}</td>
                    <td>
                      {b.detalle && (
                        <Boton
                          variante="fantasma"
                          tamano="chico"
                          icono={abierta === b.bitacoraId ? ChevronUp : ChevronDown}
                          aria-expanded={abierta === b.bitacoraId}
                          aria-controls={`detalle-${b.bitacoraId}`}
                          onClick={() => setAbierta(abierta === b.bitacoraId ? null : b.bitacoraId)}
                        >
                          {abierta === b.bitacoraId ? "Ocultar" : "Ver"}
                        </Boton>
                      )}
                    </td>
                  </tr>
                  {abierta === b.bitacoraId && (
                    <tr id={`detalle-${b.bitacoraId}`}>
                      <td colSpan={7}>
                        <Detalle detalle={b.detalle} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </Tabla>
          {pagina.totalPaginas > 1 && (
            <nav className="paginacion" aria-label="Paginación">
              <span className="suave">
                Página {pagina.numeroPagina} de {pagina.totalPaginas}
              </span>
              <Boton
                tamano="chico"
                icono={ChevronLeft}
                disabled={pagina.numeroPagina <= 1}
                onClick={() => buscar(filtros, pagina.numeroPagina - 1)}
              >
                Anterior
              </Boton>
              <Boton
                tamano="chico"
                disabled={pagina.numeroPagina >= pagina.totalPaginas}
                onClick={() => buscar(filtros, pagina.numeroPagina + 1)}
              >
                Siguiente
                <ChevronRight size={15} aria-hidden="true" />
              </Boton>
            </nav>
          )}
        </Tarjeta>
      )}
    </Pagina>
  );
}

// Con { antes, despues } se muestran lado a lado; cualquier otro detalle, tal cual.
function Detalle({ detalle }) {
  const json = (v) => JSON.stringify(v, null, 2);
  if (detalle && typeof detalle === "object" && ("antes" in detalle || "despues" in detalle)) {
    const { antes, despues, ...resto } = detalle;
    return (
      <div className="detalle-bitacora">
        <div>
          <div className="detalle-titulo">Antes</div>
          <pre>{json(antes ?? null)}</pre>
        </div>
        <div>
          <div className="detalle-titulo">Después</div>
          <pre>{json(despues ?? null)}</pre>
        </div>
        {Object.keys(resto).length > 0 && (
          <div>
            <div className="detalle-titulo">Otros datos</div>
            <pre>{json(resto)}</pre>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="detalle-bitacora">
      <pre>{json(detalle)}</pre>
    </div>
  );
}
