import { useCallback, useEffect, useState } from "react";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import {
  cambiarEstadoUsuario,
  crearUsuario,
  editarUsuario,
  listarUsuarios,
  resetearContrasena,
  rolesAsignables,
} from "../../services/seg.js";

const P = "SEG-02";
const VACIO = { nombreUsuario: "", nombreCompleto: "", correo: "", rolId: "" };

// Fecha y hora de Honduras que manda la API (yyyy-MM-ddTHH:mm:ss), sin convertir de zona.
const fechaHora = (s) => (s ? s.replace("T", " ").slice(0, 16) : "—");

// SEG-02 Usuarios: crear, editar, activar o desactivar, asignar rol y resetear la contraseña.
export default function Usuarios() {
  const { usuario: yo, puede } = useSesion();
  const [filtros, setFiltros] = useState({ texto: "", rolId: "", activo: "" });
  const [listado, setListado] = useState(null);
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState(null);
  const [formulario, setFormulario] = useState(null); // { id?, datos }
  const [temporal, setTemporal] = useState(null); // contraseña temporal, se muestra una vez
  const [confirmar, setConfirmar] = useState(null); // { texto, accion }
  const [aviso, setAviso] = useState(null);

  const buscar = useCallback(
    (f) =>
      listarUsuarios(f)
        .then((l) => {
          setListado(l);
          setError(null);
        })
        .catch(setError),
    []
  );

  useEffect(() => {
    buscar({});
    rolesAsignables().then(setRoles).catch(setError);
  }, [buscar]);

  function enviarFiltros(e) {
    e.preventDefault();
    buscar(filtros);
  }

  async function ejecutar(promesa, mensaje) {
    setError(null);
    setAviso(null);
    try {
      const r = await promesa;
      if (mensaje) setAviso(mensaje);
      await buscar(filtros);
      return r;
    } catch (e) {
      setError(e);
      return null;
    }
  }

  function pedirEstado(u) {
    const activar = !u.activo;
    setConfirmar({
      texto: `¿${activar ? "Activar" : "Desactivar"} al usuario ${u.nombreUsuario}?`,
      accion: () => ejecutar(cambiarEstadoUsuario(u.usuarioId, activar), activar ? "Usuario activado." : "Usuario desactivado."),
    });
  }

  function pedirReseteo(u) {
    setConfirmar({
      texto: `¿Resetear la contraseña de ${u.nombreUsuario}? Se cerrarán sus sesiones y deberá cambiarla al entrar.`,
      accion: async () => {
        const r = await ejecutar(resetearContrasena(u.usuarioId));
        if (r) setTemporal(r);
      },
    });
  }

  const editar = puede(P, "EDITAR");

  return (
    <>
      <header className="encabezado-pantalla">
        <h1>Usuarios</h1>
      </header>
      <section className="cuerpo-pantalla">
        <form className="barra" onSubmit={enviarFiltros}>
          <div className="campo">
            <label htmlFor="f-texto">Buscar</label>
            <input
              id="f-texto"
              value={filtros.texto}
              onChange={(e) => setFiltros({ ...filtros, texto: e.target.value })}
              placeholder="Usuario, nombre o correo"
              maxLength={100}
            />
          </div>
          <div className="campo">
            <label htmlFor="f-rol">Rol</label>
            <select id="f-rol" value={filtros.rolId} onChange={(e) => setFiltros({ ...filtros, rolId: e.target.value })}>
              <option value="">Todos</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="f-estado">Estado</label>
            <select
              id="f-estado"
              value={filtros.activo}
              onChange={(e) => setFiltros({ ...filtros, activo: e.target.value })}
            >
              <option value="">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
          <button type="submit" className="boton">
            Buscar
          </button>
          {puede(P, "CREAR") && (
            <button
              type="button"
              className="boton boton-primario barra-derecha"
              onClick={() => setFormulario({ datos: VACIO })}
            >
              Nuevo usuario
            </button>
          )}
        </form>

        {aviso && <div className="alerta alerta-exito aviso-tope">{aviso}</div>}
        {!formulario && <MensajeError error={error} />}

        {listado?.truncado && (
          <div className="alerta alerta-aviso aviso-tope">
            Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
          </div>
        )}

        {listado && (
          <div className="tarjeta">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  {editar && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {listado.items.map((u) => (
                  <tr key={u.usuarioId}>
                    <td>{u.nombreUsuario}</td>
                    <td>{u.nombreCompleto}</td>
                    <td>{u.correo ?? <span className="suave">—</span>}</td>
                    <td>{u.rol}</td>
                    <td>
                      <span className={`etiqueta ${u.activo ? "etiqueta-exito" : "etiqueta-neutra"}`}>
                        {u.activo ? "Activo" : "Inactivo"}
                      </span>
                      {u.bloqueado && <span className="etiqueta etiqueta-error">Bloqueado</span>}
                      {u.debeCambiarContrasena && <span className="etiqueta etiqueta-aviso">Contraseña temporal</span>}
                    </td>
                    <td>{fechaHora(u.fechaUltimoAcceso)}</td>
                    {editar && (
                      <td>
                        <div className="acciones-fila">
                          <button
                            type="button"
                            className="boton boton-chico"
                            onClick={() =>
                              setFormulario({
                                id: u.usuarioId,
                                datos: {
                                  nombreUsuario: u.nombreUsuario,
                                  nombreCompleto: u.nombreCompleto,
                                  correo: u.correo ?? "",
                                  rolId: String(u.rolId),
                                },
                              })
                            }
                          >
                            Editar
                          </button>
                          {u.usuarioId !== yo?.usuarioId && (
                            <button type="button" className="boton boton-chico" onClick={() => pedirEstado(u)}>
                              {u.activo ? "Desactivar" : "Activar"}
                            </button>
                          )}
                          <button type="button" className="boton boton-chico" onClick={() => pedirReseteo(u)}>
                            Resetear contraseña
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {listado.items.length === 0 && <div className="tabla-vacia">No hay usuarios con esos filtros.</div>}
          </div>
        )}
      </section>

      {formulario && (
        <FormularioUsuario
          inicial={formulario}
          roles={roles}
          alCerrar={() => setFormulario(null)}
          alGuardar={async (datos) => {
            const cuerpo = {
              nombreCompleto: datos.nombreCompleto.trim(),
              correo: datos.correo.trim() || null,
              rolId: Number(datos.rolId),
            };
            if (formulario.id) {
              await editarUsuario(formulario.id, cuerpo);
              setAviso("Usuario actualizado.");
            } else {
              setTemporal(await crearUsuario({ ...cuerpo, nombreUsuario: datos.nombreUsuario.trim() }));
            }
            setFormulario(null);
            await buscar(filtros);
          }}
        />
      )}

      {temporal && (
        <Modal
          titulo="Contraseña temporal"
          alCerrar={() => setTemporal(null)}
          pie={
            <button type="button" className="boton boton-primario" onClick={() => setTemporal(null)}>
              Ya la anoté
            </button>
          }
        >
          <p>
            Entregue esta contraseña a <strong>{temporal.nombreUsuario}</strong>. Deberá cambiarla al entrar.
          </p>
          <div className="contrasena-temporal">{temporal.contrasenaTemporal}</div>
          <div className="alerta alerta-aviso">No se volverá a mostrar.</div>
        </Modal>
      )}

      {confirmar && (
        <Modal
          titulo="Confirmar"
          alCerrar={() => setConfirmar(null)}
          pie={
            <>
              <button type="button" className="boton" onClick={() => setConfirmar(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="boton boton-primario"
                onClick={() => {
                  const accion = confirmar.accion;
                  setConfirmar(null);
                  accion();
                }}
              >
                Aceptar
              </button>
            </>
          }
        >
          <p>{confirmar.texto}</p>
        </Modal>
      )}
    </>
  );
}

function FormularioUsuario({ inicial, roles, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState(inicial.datos);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const nuevo = !inicial.id;
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await alGuardar(datos);
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={nuevo ? "Nuevo usuario" : `Editar ${inicial.datos.nombreUsuario}`} alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar} noValidate>
        {nuevo && (
          <div className="campo">
            <label htmlFor="u-usuario">Usuario</label>
            <input id="u-usuario" value={datos.nombreUsuario} onChange={cambiar("nombreUsuario")} maxLength={50} autoFocus />
          </div>
        )}
        <div className="campo">
          <label htmlFor="u-nombre">Nombre completo</label>
          <input id="u-nombre" value={datos.nombreCompleto} onChange={cambiar("nombreCompleto")} maxLength={150} />
        </div>
        <div className="campo">
          <label htmlFor="u-correo">Correo (opcional)</label>
          <input id="u-correo" type="email" value={datos.correo} onChange={cambiar("correo")} maxLength={150} />
        </div>
        <div className="campo">
          <label htmlFor="u-rol">Rol</label>
          <select id="u-rol" value={datos.rolId} onChange={cambiar("rolId")}>
            <option value="">Seleccione…</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </div>
        {nuevo && <p className="suave">El sistema generará una contraseña temporal y la mostrará una sola vez.</p>}
        <MensajeError error={error} />
        <div className="modal-pie">
          <button type="button" className="boton" onClick={alCerrar}>
            Cancelar
          </button>
          <button type="submit" className="boton boton-primario" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
