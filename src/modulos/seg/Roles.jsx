import { Pencil, Plus, Power } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import { ESTADO_POR_OMISION } from "../../componentes/estado.js";
import FiltroEstado from "../../componentes/FiltroEstado.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { cambiarEstadoRol, crearRol, editarRol, listarRoles } from "../../services/seg.js";

const P = "SEG-03";

// SEG-03 Roles. El rol de sistema no se desactiva; un rol con usuarios activos tampoco. Filtro de estado con los
// activos por omisión (Fase 9D); al cambiarlo se vuelve a consultar.
export default function Roles() {
  const { puede } = useSesion();
  const [roles, setRoles] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [formulario, setFormulario] = useState(null); // { id?, datos }
  const [estado, setEstado] = useState(ESTADO_POR_OMISION);

  const cargar = useCallback(
    () =>
      listarRoles(estado)
        .then(setRoles)
        .catch(setError),
    [estado]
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
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton
            variante="primario"
            icono={Plus}
            onClick={() => setFormulario({ datos: { nombre: "", descripcion: "" } })}
          >
            Nuevo rol
          </Boton>
        )
      }
    >
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!formulario && <MensajeError error={error} />}

      <Tarjeta>
        <div className="filtros">
          <FiltroEstado id="r-estado" valor={estado} alCambiar={setEstado} />
        </div>
      </Tarjeta>

      {roles && (
        <Tarjeta titulo="Roles" subtitulo="Los permisos de cada rol se asignan en Permisos." sinRelleno>
          <Tabla etiqueta="Roles" hayFilas={roles.length > 0}>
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
              {roles.map((r) => {
                const bloqueado = r.activo && r.usuariosActivos > 0;
                return (
                  <tr key={r.rolId}>
                    <td className="nowrap">
                      <strong>{r.nombre}</strong>{" "}
                      {r.esSistema && <span className="etiqueta etiqueta-info">Sistema</span>}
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
                        <div className="grupo-botones">
                          <Boton
                            tamano="chico"
                            icono={Pencil}
                            onClick={() =>
                              setFormulario({
                                id: r.rolId,
                                datos: { nombre: r.nombre, descripcion: r.descripcion ?? "" },
                              })
                            }
                          >
                            Editar
                          </Boton>
                          {!r.esSistema && (
                            <Boton
                              tamano="chico"
                              icono={Power}
                              variante={r.activo ? "peligro" : "secundario"}
                              onClick={() => cambiarEstado(r)}
                              disabled={bloqueado}
                              title={bloqueado ? "Tiene usuarios activos: reasígnelos o desactívelos primero." : undefined}
                            >
                              {r.activo ? "Desactivar" : "Activar"}
                            </Boton>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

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
    </Pagina>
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
        <Campo id="r-nombre" etiqueta="Nombre">
          <input
            id="r-nombre"
            value={datos.nombre}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
            maxLength={50}
            autoFocus
          />
        </Campo>
        <Campo id="r-descripcion" etiqueta="Descripción (opcional)">
          <textarea
            id="r-descripcion"
            rows={3}
            value={datos.descripcion}
            onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
            maxLength={200}
          />
        </Campo>
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
