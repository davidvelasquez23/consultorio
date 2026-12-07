import { useCallback, useEffect, useState } from "react";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { cambiarEstadoRol, crearRol, editarRol, listarRoles } from "../../services/seg.js";

const P = "SEG-03";

// SEG-03 Roles. El rol de sistema no se desactiva; un rol con usuarios activos tampoco.
export default function Roles() {
  const { puede } = useSesion();
  const [roles, setRoles] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [formulario, setFormulario] = useState(null); // { id?, datos }

  const cargar = useCallback(
    () =>
      listarRoles()
        .then(setRoles)
        .catch(setError),
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function cambiarEstado(r) {
    setError(null);
    setAviso(null);
    try {
      await cambiarEstadoRol(r.rolId, !r.activo);
      setAviso(r.activo ? "Rol desactivado." : "Rol activado.");
      await cargar();
    } catch (e) {
      setError(e);
    }
  }

  const editar = puede(P, "EDITAR");

  return (
    <>
      <header className="encabezado-pantalla">
        <h1>Roles</h1>
      </header>
      <section className="cuerpo-pantalla">
        {puede(P, "CREAR") && (
          <div className="barra">
            <button
              type="button"
              className="boton boton-primario barra-derecha"
              onClick={() => setFormulario({ datos: { nombre: "", descripcion: "" } })}
            >
              Nuevo rol
            </button>
          </div>
        )}

        {aviso && <div className="alerta alerta-exito aviso-tope">{aviso}</div>}
        {!formulario && <MensajeError error={error} />}

        {roles && (
          <div className="tarjeta">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Rol</th>
                  <th>Descripción</th>
                  <th className="centro">Usuarios activos</th>
                  <th className="centro">Usuarios en total</th>
                  <th>Estado</th>
                  {editar && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => (
                  <tr key={r.rolId}>
                    <td>
                      {r.nombre} {r.esSistema && <span className="etiqueta etiqueta-aviso">Sistema</span>}
                    </td>
                    <td>{r.descripcion ?? <span className="suave">—</span>}</td>
                    <td className="centro">{r.usuariosActivos}</td>
                    <td className="centro">{r.usuariosTotal}</td>
                    <td>
                      <span className={`etiqueta ${r.activo ? "etiqueta-exito" : "etiqueta-neutra"}`}>
                        {r.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    {editar && (
                      <td>
                        <div className="acciones-fila">
                          <button
                            type="button"
                            className="boton boton-chico"
                            onClick={() =>
                              setFormulario({
                                id: r.rolId,
                                datos: { nombre: r.nombre, descripcion: r.descripcion ?? "" },
                              })
                            }
                          >
                            Editar
                          </button>
                          {!r.esSistema && (
                            <button
                              type="button"
                              className="boton boton-chico"
                              onClick={() => cambiarEstado(r)}
                              disabled={r.activo && r.usuariosActivos > 0}
                              title={
                                r.activo && r.usuariosActivos > 0
                                  ? "Tiene usuarios activos: reasígnelos o desactívelos primero."
                                  : undefined
                              }
                            >
                              {r.activo ? "Desactivar" : "Activar"}
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formulario && (
        <FormularioRol
          inicial={formulario}
          alCerrar={() => setFormulario(null)}
          alGuardar={async (datos) => {
            const cuerpo = { nombre: datos.nombre.trim(), descripcion: datos.descripcion.trim() || null };
            if (formulario.id) await editarRol(formulario.id, cuerpo);
            else await crearRol(cuerpo);
            setAviso(formulario.id ? "Rol actualizado." : "Rol creado. Asigne sus permisos en Permisos.");
            setFormulario(null);
            await cargar();
          }}
        />
      )}
    </>
  );
}

function FormularioRol({ inicial, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState(inicial.datos);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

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
    <Modal titulo={inicial.id ? "Editar rol" : "Nuevo rol"} alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="r-nombre">Nombre</label>
          <input
            id="r-nombre"
            value={datos.nombre}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
            maxLength={50}
            autoFocus
          />
        </div>
        <div className="campo">
          <label htmlFor="r-descripcion">Descripción (opcional)</label>
          <textarea
            id="r-descripcion"
            rows={3}
            value={datos.descripcion}
            onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
            maxLength={200}
          />
        </div>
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
