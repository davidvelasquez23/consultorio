import { FolderOpen, Search, TriangleAlert, UserRoundSearch } from "lucide-react";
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
import { antecedentes as apiAntecedentes } from "../../services/cli.js";
import { pacientes } from "../../services/pac.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { fechaCorta } from "../cfg/cfg.js";
import { edad } from "../pac/pac.js";
import Adjuntos from "./Adjuntos.jsx";
import Antecedentes from "./Antecedentes.jsx";
import Atenciones from "./Atenciones.jsx";
import { alergiasVigentes, PANTALLAS, rutaExpediente } from "./cli.js";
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
        <Link className="boton boton-secundario" to={`/cli/${pantalla}`}>
          <UserRoundSearch size={17} aria-hidden="true" />
          Cambiar paciente
        </Link>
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

      {alergias.length > 0 && (
        <div className="cli-alergias" role="alert">
          <TriangleAlert size={20} aria-hidden="true" />
          <div>
            <strong>Alergias:</strong> {alergias.join(", ")}
          </div>
        </div>
      )}
      <MensajeError error={error} />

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
        paciente={paciente}
        hoy={hoy}
        antecedentes={listaAntecedentes}
        alCambiarAntecedentes={cargarAntecedentes}
      />
    </Pagina>
  );
}

// Sin paciente elegido: búsqueda (la misma de PAC-01, que exige PAC-01 · VER).
function BuscarPaciente({ pantalla }) {
  const { puede } = useSesion();
  const [texto, setTexto] = useState("");
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);

  const buscar = (t) =>
    pacientes
      .listar(t)
      .then((l) => {
        setListado(l);
        setError(null);
      })
      .catch(setError);

  if (!puede("PAC-01", "VER"))
    return (
      <Alerta tipo="aviso">
        Para buscar pacientes su rol necesita ver la pantalla Pacientes. Puede abrir el expediente desde la agenda.
      </Alerta>
    );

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
                    </strong>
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
