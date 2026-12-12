import { FolderOpen, Search, Trash2, TriangleAlert, UserRoundSearch } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { antecedentes as apiAntecedentes, pacientesExpediente as pacientes } from "../../services/cli.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { fechaCorta } from "../cfg/cfg.js";
import { avisoPacienteInactivo, edad } from "../pac/pac.js";
import Adjuntos from "./Adjuntos.jsx";
import Antecedentes from "./Antecedentes.jsx";
import Atenciones from "./Atenciones.jsx";
import { alergiasVigentes, PANTALLAS, resumenEliminado, rutaExpediente } from "./cli.js";
import EliminarHistorial from "./EliminarHistorial.jsx";
import Historial from "./Historial.jsx";
import Recetas from "./Recetas.jsx";

const PANELES = { "CLI-01": Antecedentes, "CLI-02": Atenciones, "CLI-03": Recetas, "CLI-04": Adjuntos, "CLI-05": Historial };

// Expediente clínico: CLI-01 a CLI-05 son pestañas del mismo paciente (?paciente=id). Cada pestaña
// es su pantalla del menú y exige su VER. La alerta de alergias se ve siempre (con CLI-01 · VER).
export default function Expediente({ pantalla }) {
  const [params] = useSearchParams();
  const pacienteId = Number(params.get("paciente")) || null;
  if (!pacienteId) return <BuscarPaciente pantalla={pantalla} />;
  // Con key, cambiar de paciente empieza de cero (sin datos del anterior).
  return <ExpedientePaciente key={pacienteId} pacienteId={pacienteId} pantalla={pantalla} />;
}

function ExpedientePaciente({ pacienteId, pantalla }) {
  const { puede } = useSesion();
  const [paciente, setPaciente] = useState(null);
  const [hoy, setHoy] = useState(null);
  const [listaAntecedentes, setListaAntecedentes] = useState(null);
  const [error, setError] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [eliminado, setEliminado] = useState(null); // conteos de lo borrado
  const [version, setVersion] = useState(0); // al eliminar, el panel se vuelve a montar y recarga

  useEffect(() => {
    obtenerFechaSistema()
      .then((f) => setHoy(f.hoy))
      .catch(setError);
  }, []);

  const cargarAntecedentes = useCallback(() => {
    if (!puede("CLI-01", "VER")) return Promise.resolve();
    return apiAntecedentes.listar(pacienteId).then(setListaAntecedentes).catch(setError);
  }, [pacienteId, puede]);

  useEffect(() => {
    pacientes.obtener(pacienteId).then(setPaciente).catch(setError);
    cargarAntecedentes();
  }, [pacienteId, cargarAntecedentes]);

  if (!paciente || !hoy) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  const Panel = PANELES[pantalla];
  const alergias = alergiasVigentes(listaAntecedentes);

  return (
    <Pagina
      acciones={
        <div className="grupo-botones">
          <Link className="boton boton-secundario" to={`/cli/${pantalla}`}>
            <UserRoundSearch size={17} aria-hidden="true" />
            Cambiar paciente
          </Link>
          {puede("CLI-05", "ELIMINAR") && (
            <Boton variante="peligro" icono={Trash2} onClick={() => setEliminando(true)}>
              Eliminar historial clínico
            </Boton>
          )}
        </div>
      }
    >
      <Tarjeta>
        <div className="cli-paciente">
          <div>
            <h2 className="cli-paciente-nombre">
              {paciente.apellidos}, {paciente.nombres}
            </h2>
            <p className="suave">
              {edad(paciente.fechaNacimiento, hoy)} · {paciente.sexo === "F" ? "Femenino" : "Masculino"} · nació el{" "}
              {fechaCorta(paciente.fechaNacimiento)}
              {paciente.identificacion && <> · {paciente.identificacion}</>}
              {paciente.telefono && <> · Tel. {paciente.telefono}</>}
            </p>
          </div>
          {paciente.tipoSangre && <span className="etiqueta etiqueta-neutra">Sangre {paciente.tipoSangre}</span>}
        </div>
      </Tarjeta>

      {!paciente.activo && <Alerta tipo="aviso">{avisoPacienteInactivo(paciente)}</Alerta>}

      {alergias.length > 0 && (
        <div className="cli-alergias" role="alert">
          <TriangleAlert size={20} aria-hidden="true" />
          <div>
            <strong>Alergias:</strong> {alergias.join(", ")}
          </div>
        </div>
      )}
      <MensajeError error={error} />
      {eliminado && (
        <Alerta tipo="exito">
          Historial clínico eliminado: {resumenEliminado(eliminado)}.
          {eliminado.archivosNoBorrados > 0 && (
            <div>
              {eliminado.archivosNoBorrados === 1 ? "Un archivo no se pudo" : `${eliminado.archivosNoBorrados} archivos no se pudieron`} borrar del
              almacén; ya no está ligado a ningún registro. Avise al administrador del sistema.
            </div>
          )}
        </Alerta>
      )}

      <nav className="cli-pestanas" aria-label="Expediente">
        {PANTALLAS.filter((p) => puede(p.codigo, "VER")).map((p) => (
          <Link
            key={p.codigo}
            to={rutaExpediente(p.codigo, pacienteId)}
            className={`cli-pestana ${p.codigo === pantalla ? "cli-pestana-activa" : ""}`}
            aria-current={p.codigo === pantalla ? "page" : undefined}
          >
            {p.nombre}
          </Link>
        ))}
      </nav>

      <Panel
        key={version}
        paciente={paciente}
        hoy={hoy}
        antecedentes={listaAntecedentes}
        alCambiarAntecedentes={cargarAntecedentes}
      />

      {eliminando && (
        <EliminarHistorial
          paciente={paciente}
          alCerrar={() => setEliminando(false)}
          alEliminado={(r) => {
            setEliminando(false);
            setEliminado(r);
            setVersion((v) => v + 1);
            cargarAntecedentes();
          }}
        />
      )}
    </Pagina>
  );
}

// Sin paciente elegido: búsqueda rápida (la de PAC-01), con VER en PAC-01 o en cualquier pantalla CLI.
function BuscarPaciente({ pantalla }) {
  const [texto, setTexto] = useState("");
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);

  const buscar = (t) =>
    pacientes
      .buscar(t)
      .then((l) => {
        setListado(l);
        setError(null);
      })
      .catch(setError);

  return (
    <Pagina>
      <Tarjeta titulo="Expediente clínico" subtitulo="Busque el paciente para abrir su expediente.">
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(texto);
          }}
        >
          <Campo id="cli-buscar" etiqueta="Buscar paciente" className="pac-buscador">
            <input
              id="cli-buscar"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Nombre, identidad, pasaporte o teléfono"
              maxLength={100}
              autoFocus
            />
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <MensajeError error={error} />
      {listado?.truncado && (
        <Alerta tipo="aviso">
          Mostrando {listado.items.length} de {listado.totalFilas}; escriba más datos para afinar la búsqueda.
        </Alerta>
      )}
      {listado && (
        <Tarjeta titulo="Pacientes" subtitulo={`${listado.totalFilas} encontrados`} sinRelleno>
          <Tabla etiqueta="Pacientes" hayFilas={listado.items.length > 0} vacia="No hay pacientes con esa búsqueda.">
            <thead>
              <tr>
                <th>Paciente</th>
                <th className="nowrap">Identificación</th>
                <th className="nowrap">Nacimiento</th>
                <th className="nowrap">Teléfono</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((p) => (
                <tr key={p.pacienteId}>
                  <td>
                    <strong>
                      {p.apellidos}, {p.nombres}
                    </strong>{" "}
                    {!p.activo && <span className="etiqueta etiqueta-neutra">Inactivo</span>}
                  </td>
                  <td className="nowrap">{p.identificacion ?? <span className="suave">—</span>}</td>
                  <td className="nowrap">{fechaCorta(p.fechaNacimiento)}</td>
                  <td className="nowrap">{p.telefono ?? <span className="suave">—</span>}</td>
                  <td>
                    <Link className="boton boton-secundario boton-chico" to={rutaExpediente(pantalla, p.pacienteId)}>
                      <FolderOpen size={15} aria-hidden="true" />
                      Abrir expediente
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
    </Pagina>
  );
}
