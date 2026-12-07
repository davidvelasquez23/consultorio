import { Fragment, useCallback, useEffect, useState } from "react";
import MensajeError from "../../componentes/MensajeError.jsx";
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

  if (!filtros)
    return error ? (
      <section className="cuerpo-pantalla">
        <MensajeError error={error} />
      </section>
    ) : (
      <div className="cargando">Cargando…</div>
    );

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  return (
    <>
      <header className="encabezado-pantalla">
        <h1>Bitácora</h1>
      </header>
      <section className="cuerpo-pantalla">
        <form
          className="barra"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <div className="campo">
            <label htmlFor="b-desde">Desde</label>
            <input id="b-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </div>
          <div className="campo">
            <label htmlFor="b-hasta">Hasta</label>
            <input id="b-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </div>
          <div className="campo">
            <label htmlFor="b-usuario">Usuario</label>
            <select id="b-usuario" value={filtros.usuarioId} onChange={cambiar("usuarioId")}>
              <option value="">Todos</option>
              {opciones?.usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="b-pantalla">Pantalla</label>
            <select id="b-pantalla" value={filtros.pantalla} onChange={cambiar("pantalla")}>
              <option value="">Todas</option>
              {opciones?.pantallas.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.codigo} · {p.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="b-accion">Acción</label>
            <select id="b-accion" value={filtros.accion} onChange={cambiar("accion")}>
              <option value="">Todas</option>
              {opciones?.acciones.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="boton">
            Buscar
          </button>
        </form>

        <MensajeError error={error} />

        {pagina && (
          <>
            <div className="tarjeta">
              <table className="tabla">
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
                        <td>{fechaHora(b.fecha)}</td>
                        <td>{b.nombreUsuario ?? <span className="suave">—</span>}</td>
                        <td>{b.pantalla ?? <span className="suave">—</span>}</td>
                        <td>{b.accion}</td>
                        <td>{b.entidad ? `${b.entidad} ${b.entidadId ?? ""}` : <span className="suave">—</span>}</td>
                        <td>{b.direccionIp ?? <span className="suave">—</span>}</td>
                        <td>
                          {b.detalle && (
                            <button
                              type="button"
                              className="boton-enlace"
                              onClick={() => setAbierta(abierta === b.bitacoraId ? null : b.bitacoraId)}
                            >
                              {abierta === b.bitacoraId ? "Ocultar" : "Ver"}
                            </button>
                          )}
                        </td>
                      </tr>
                      {abierta === b.bitacoraId && (
                        <tr>
                          <td colSpan={7}>
                            <Detalle detalle={b.detalle} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
              {pagina.items.length === 0 && <div className="tabla-vacia">No hay registros con esos filtros.</div>}
            </div>
            {pagina.totalPaginas > 1 && (
              <div className="paginacion">
                <span className="suave">
                  {pagina.totalFilas} registros · Página {pagina.numeroPagina} de {pagina.totalPaginas}
                </span>
                <button
                  type="button"
                  className="boton boton-chico"
                  disabled={pagina.numeroPagina <= 1}
                  onClick={() => buscar(filtros, pagina.numeroPagina - 1)}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="boton boton-chico"
                  disabled={pagina.numeroPagina >= pagina.totalPaginas}
                  onClick={() => buscar(filtros, pagina.numeroPagina + 1)}
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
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
