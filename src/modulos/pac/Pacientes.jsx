import { FolderOpen, Pencil, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { pacientes } from "../../services/pac.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { fechaCorta } from "../cfg/cfg.js";
import { primeraPantalla, rutaExpediente } from "../cli/cli.js";
import FormularioPaciente from "./FormularioPaciente.jsx";
import { edad } from "./pac.js";

const P = "PAC-01";
const vacio = <span className="suave">—</span>;

// PAC-01 Pacientes: búsqueda rápida sin tildes (nombre, identificación o teléfono), crear y editar.
// Los pacientes no se desactivan (F4A-5).
export default function Pacientes() {
  const { puede } = useSesion();
  const [texto, setTexto] = useState("");
  const [listado, setListado] = useState(null);
  const [hoy, setHoy] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [formulario, setFormulario] = useState(null); // { item } (item null = nuevo)
  const pantallaExpediente = primeraPantalla(puede);
  const conAcciones = puede(P, "EDITAR") || pantallaExpediente;

  const buscar = useCallback(
    (t) =>
      pacientes
        .listar(t)
        .then((l) => {
          setListado(l);
          setError(null);
        })
        .catch(setError),
    []
  );

  useEffect(() => {
    buscar("");
    obtenerFechaSistema()
      .then((f) => setHoy(f.hoy))
      .catch(setError);
  }, [buscar]);

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={Plus} onClick={() => setFormulario({ item: null })}>
            Nuevo paciente
          </Boton>
        )
      }
    >
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            setAviso(null);
            buscar(texto);
          }}
        >
          <Campo id="PAC-01-texto" etiqueta="Buscar paciente" className="pac-buscador">
            <input
              id="PAC-01-texto"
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

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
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
                <th className="nowrap">Edad</th>
                <th>Sexo</th>
                <th className="nowrap">Teléfono</th>
                {conAcciones && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {listado.items.map((p) => (
                <tr key={p.pacienteId}>
                  <td>
                    <strong>
                      {p.apellidos}, {p.nombres}
                    </strong>
                    {p.tipoSangre && <span className="etiqueta etiqueta-neutra pac-sangre">{p.tipoSangre}</span>}
                  </td>
                  <td className="nowrap">{p.identificacion ?? vacio}</td>
                  <td className="nowrap">{fechaCorta(p.fechaNacimiento)}</td>
                  <td className="nowrap">{edad(p.fechaNacimiento, hoy)}</td>
                  <td>{p.sexo === "F" ? "F" : "M"}</td>
                  <td className="nowrap">{p.telefono ?? vacio}</td>
                  {conAcciones && (
                    <td>
                      <div className="grupo-botones pac-acciones">
                        {puede(P, "EDITAR") && (
                          <Boton tamano="chico" icono={Pencil} onClick={() => setFormulario({ item: p })}>
                            Editar
                          </Boton>
                        )}
                        {pantallaExpediente && (
                          <Link className="boton boton-secundario boton-chico" to={rutaExpediente(pantallaExpediente, p.pacienteId)}>
                            <FolderOpen size={15} aria-hidden="true" />
                            Expediente
                          </Link>
                        )}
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
        <FormularioPaciente
          item={formulario.item}
          hoy={hoy}
          alCerrar={() => setFormulario(null)}
          alGuardado={(p) => {
            setFormulario(null);
            setAviso(formulario.item ? "Cambios guardados." : `Paciente ${p.nombres} ${p.apellidos} creado.`);
            buscar(texto);
          }}
        />
      )}
    </Pagina>
  );
}
