import { KeyRound, Pencil, Plus, Power, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import {
  cambiarEstadoUsuario,
  crearUsuario,
  editarUsuario,
  listarUsuarios,
  medicosLigables,
  resetearContrasena,
  rolesAsignables,
  sucursalesAsignables,
} from "../../services/seg.js";
import { muestraSucursalesEnUsuarios } from "../../seguridad/sucursales.js";

const P = "SEG-02";
const VACIO = { nombreUsuario: "", nombreCompleto: "", correo: "", rolId: "", medicoId: "", sucursalIds: [] };

// Fecha y hora de Honduras que manda la API (yyyy-MM-ddTHH:mm:ss), sin convertir de zona.
const fechaHora = (s) => (s ? s.replace("T", " ").slice(0, 16) : "—");

// SEG-02 Usuarios: crear, editar, activar o desactivar, asignar rol, ligar a un médico, asignar sucursales
// (solo si hay más de una activa; con una, la base asigna esa) y resetear la contraseña.
export default function Usuarios() {
  const { usuario: yo, puede } = useSesion();
  const [filtros, setFiltros] = useState({ texto: "", rolId: "", activo: "" });
  const [listado, setListado] = useState(null);
  const [roles, setRoles] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [error, setError] = useState(null);
  const [formulario, setFormulario] = useState(null); // { id?, datos }
  const [temporal, setTemporal] = useState(null); // contraseña temporal, se muestra una vez
  const [confirmar, setConfirmar] = useState(null); // { titulo, texto, boton, peligro, accion }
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
    medicosLigables().then(setMedicos).catch(setError);
    sucursalesAsignables().then(setSucursales).catch(setError);
  }, [buscar]);
  const conSucursales = muestraSucursalesEnUsuarios(sucursales);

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
      titulo: activar ? "Activar usuario" : "Desactivar usuario",
      texto: activar
        ? `¿Activar al usuario ${u.nombreUsuario}? Podrá volver a entrar al sistema.`
        : `¿Desactivar al usuario ${u.nombreUsuario}? No podrá entrar y sus sesiones abiertas se cerrarán.`,
      boton: activar ? "Activar" : "Desactivar",
      peligro: !activar,
      accion: () => ejecutar(cambiarEstadoUsuario(u.usuarioId, activar), activar ? "Usuario activado." : "Usuario desactivado."),
    });
  }

  function pedirReseteo(u) {
    setConfirmar({
      titulo: "Resetear contraseña",
      texto: `¿Resetear la contraseña de ${u.nombreUsuario}? Se cerrarán sus sesiones y deberá cambiarla al entrar.`,
      boton: "Resetear",
      peligro: true,
      accion: async () => {
        const r = await ejecutar(resetearContrasena(u.usuarioId));
        if (r) setTemporal(r);
      },
    });
  }

  const editar = puede(P, "EDITAR");

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={Plus} onClick={() => setFormulario({ datos: VACIO })}>
            Nuevo usuario
          </Boton>
        )
      }
    >
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <Campo id="f-texto" etiqueta="Buscar">
            <input
              id="f-texto"
              value={filtros.texto}
              onChange={(e) => setFiltros({ ...filtros, texto: e.target.value })}
              placeholder="Usuario, nombre o correo"
              maxLength={100}
            />
          </Campo>
          <Campo id="f-rol" etiqueta="Rol">
            <select id="f-rol" value={filtros.rolId} onChange={(e) => setFiltros({ ...filtros, rolId: e.target.value })}>
              <option value="">Todos</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="f-estado" etiqueta="Estado">
            <select
              id="f-estado"
              value={filtros.activo}
              onChange={(e) => setFiltros({ ...filtros, activo: e.target.value })}
            >
              <option value="">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!formulario && <MensajeError error={error} />}
      {listado?.truncado && (
        <Alerta tipo="aviso">
          Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
        </Alerta>
      )}

      {listado && (
        <Tarjeta
          titulo="Usuarios"
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "usuario" : "usuarios"}`}
          sinRelleno
        >
          <Tabla etiqueta="Usuarios" hayFilas={listado.items.length > 0} vacia="No hay usuarios con esos filtros.">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Médico</th>
                <th>Estado</th>
                <th>Último acceso</th>
                {editar && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {listado.items.map((u) => (
                <tr key={u.usuarioId}>
                  <td className="nowrap">
                    <strong>{u.nombreUsuario}</strong>
                  </td>
                  <td>{u.nombreCompleto}</td>
                  <td>{u.correo ?? <span className="suave">—</span>}</td>
                  <td className="nowrap">{u.rol}</td>
                  <td>{u.medico ?? <span className="suave">—</span>}</td>
                  <td>
                    <span className={`etiqueta ${u.activo ? "etiqueta-exito" : "etiqueta-neutra"}`}>
                      {u.activo ? "Activo" : "Inactivo"}
                    </span>
                    {u.bloqueado && <span className="etiqueta etiqueta-error">Bloqueado</span>}
                    {u.debeCambiarContrasena && <span className="etiqueta etiqueta-aviso">Contraseña temporal</span>}
                  </td>
                  <td className="nowrap">{fechaHora(u.fechaUltimoAcceso)}</td>
                  {editar && (
                    <td>
                      <div className="grupo-botones">
                        <Boton
                          tamano="chico"
                          icono={Pencil}
                          onClick={() =>
                            setFormulario({
                              id: u.usuarioId,
                              datos: {
                                nombreUsuario: u.nombreUsuario,
                                nombreCompleto: u.nombreCompleto,
                                correo: u.correo ?? "",
                                rolId: String(u.rolId),
                                medicoId: u.medicoId ? String(u.medicoId) : "",
                                medico: u.medico,
                                sucursalIds: u.sucursalIds ?? [],
                              },
                            })
                          }
                        >
                          Editar
                        </Boton>
                        {u.usuarioId !== yo?.usuarioId && (
                          <Boton
                            tamano="chico"
                            icono={Power}
                            variante={u.activo ? "peligro" : "secundario"}
                            onClick={() => pedirEstado(u)}
                          >
                            {u.activo ? "Desactivar" : "Activar"}
                          </Boton>
                        )}
                        <Boton tamano="chico" icono={KeyRound} variante="peligro" onClick={() => pedirReseteo(u)}>
                          Resetear contraseña
                        </Boton>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {formulario && (
        <FormularioUsuario
          inicial={formulario}
          roles={roles}
          medicos={medicos}
          sucursales={conSucursales ? sucursales : null}
          alCerrar={() => setFormulario(null)}
          alGuardar={async (datos) => {
            const cuerpo = {
              nombreCompleto: datos.nombreCompleto.trim(),
              correo: datos.correo.trim() || null,
              rolId: Number(datos.rolId),
              medicoId: datos.medicoId ? Number(datos.medicoId) : null,
              // Sin casillas (una sola sucursal activa) no se envían: la base asigna esa.
              sucursalIds: conSucursales ? datos.sucursalIds : null,
            };
            if (formulario.id) {
              await editarUsuario(formulario.id, cuerpo);
              setAviso("Usuario actualizado.");
            } else {
              setTemporal(await crearUsuario({ ...cuerpo, nombreUsuario: datos.nombreUsuario.trim() }));
            }
            setFormulario(null);
            await buscar(filtros);
            medicosLigables().then(setMedicos).catch(setError);
          }}
        />
      )}

      {temporal && (
        <Modal
          titulo="Contraseña temporal"
          alCerrar={() => setTemporal(null)}
          pie={
            <Boton variante="primario" onClick={() => setTemporal(null)} autoFocus>
              Ya la anoté
            </Boton>
          }
        >
          <p>
            Entregue esta contraseña a <strong>{temporal.nombreUsuario}</strong>. Deberá cambiarla al entrar.
          </p>
          <div className="contrasena-temporal">{temporal.contrasenaTemporal}</div>
          <Alerta tipo="aviso">No se volverá a mostrar.</Alerta>
        </Modal>
      )}

      {confirmar && (
        <Modal
          titulo={confirmar.titulo}
          alCerrar={() => setConfirmar(null)}
          pie={
            <>
              <Boton onClick={() => setConfirmar(null)} autoFocus>
                Cancelar
              </Boton>
              <Boton
                variante={confirmar.peligro ? "peligro" : "primario"}
                onClick={() => {
                  const accion = confirmar.accion;
                  setConfirmar(null);
                  accion();
                }}
              >
                {confirmar.boton}
              </Boton>
            </>
          }
        >
          <p>{confirmar.texto}</p>
        </Modal>
      )}
    </Pagina>
  );
}

function FormularioUsuario({ inicial, roles, medicos, sucursales, alCerrar, alGuardar }) {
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
          <Campo id="u-usuario" etiqueta="Usuario" ayuda="De 3 a 50 caracteres: letras sin tildes, números, punto o guiones.">
            <input id="u-usuario" value={datos.nombreUsuario} onChange={cambiar("nombreUsuario")} maxLength={50} autoFocus />
          </Campo>
        )}
        <Campo id="u-nombre" etiqueta="Nombre completo">
          <input
            id="u-nombre"
            value={datos.nombreCompleto}
            onChange={cambiar("nombreCompleto")}
            maxLength={150}
            autoFocus={!nuevo}
          />
        </Campo>
        <Campo id="u-correo" etiqueta="Correo (opcional)">
          <input id="u-correo" type="email" value={datos.correo} onChange={cambiar("correo")} maxLength={150} />
        </Campo>
        <Campo id="u-rol" etiqueta="Rol">
          <select id="u-rol" value={datos.rolId} onChange={cambiar("rolId")}>
            <option value="">Seleccione…</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="u-medico" etiqueta="Médico ligado (opcional)" ayuda="Un médico se liga a un solo usuario.">
          <select id="u-medico" value={datos.medicoId} onChange={cambiar("medicoId")}>
            <option value="">Ninguno</option>
            {medicos.map((m) => {
              const deOtro = m.usuarioId && m.usuarioId !== inicial.id;
              return (
                <option key={m.medicoId} value={m.medicoId} disabled={deOtro}>
                  {m.nombre}
                  {deOtro ? ` (ligado a ${m.nombreUsuario})` : ""}
                </option>
              );
            })}
            {datos.medicoId && !medicos.some((m) => String(m.medicoId) === datos.medicoId) && (
              <option value={datos.medicoId}>{inicial.datos.medico ?? "Médico inactivo"} (inactivo)</option>
            )}
          </select>
        </Campo>
        {sucursales && (
          <fieldset className="usuario-sucursales">
            <legend>Sucursales</legend>
            <div className="usuario-sucursales-opciones">
              {sucursales.map((s) => (
                <label key={s.id} className="usuario-sucursal">
                  <input
                    type="checkbox"
                    checked={datos.sucursalIds.includes(s.id)}
                    onChange={(e) =>
                      setDatos({
                        ...datos,
                        sucursalIds: e.target.checked
                          ? [...datos.sucursalIds, s.id]
                          : datos.sucursalIds.filter((id) => id !== s.id),
                      })
                    }
                  />
                  {s.nombre}
                </label>
              ))}
            </div>
            <span className="campo-ayuda">Al menos una. El administrador trabaja en todas.</span>
          </fieldset>
        )}
        {nuevo && <Alerta tipo="info">El sistema generará una contraseña temporal y la mostrará una sola vez.</Alerta>}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || (sucursales && datos.sucursalIds.length === 0)}>
            {enviando ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
