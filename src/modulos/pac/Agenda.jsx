import { CalendarCheck, CalendarX, ChevronLeft, ChevronRight, Clock, FolderOpen, Plus, Search, Stethoscope, UserPlus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { citas } from "../../services/pac.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { DIAS_SEMANA, fechaCorta } from "../cfg/cfg.js";
import { primeraPantalla, rutaExpediente } from "../cli/cli.js";
import FormularioPaciente from "./FormularioPaciente.jsx";
import {
  diaCodigo,
  diaNombre,
  diasDeVista,
  ESTADOS_CITA,
  fechaLarga,
  franjas,
  horaDe,
  minutos,
  rangoDeVista,
  sumarDias,
  yaPaso,
} from "./pac.js";

const P = "PAC-02";
const ALTO_FRANJA = 46; // px de cada franja de la grilla

// PAC-02 Agenda: vista por día (una columna por médico) o por semana (un médico, una columna
// por día de atención). Las citas programadas no se cruzan (lo garantiza la base).
export default function Agenda() {
  const { puede } = useSesion();
  const [opciones, setOpciones] = useState(null);
  const [fechaSistema, setFechaSistema] = useState(null); // { hoy, ahora }
  const [vista, setVista] = useState("dia");
  const [fecha, setFecha] = useState(null);
  const [medicoId, setMedicoId] = useState("");
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [modal, setModal] = useState(null); // { tipo: "nueva" | "detalle" | "editar", ... }

  useEffect(() => {
    Promise.all([citas.opciones(), obtenerFechaSistema()])
      .then(([o, f]) => {
        setOpciones(o);
        setFechaSistema(f);
        setFecha(f.hoy);
        // Si el usuario está ligado a un médico activo, la agenda abre en ese médico
        if (o.medicoIdUsuario && o.medicos.some((m) => m.medicoId === o.medicoIdUsuario)) setMedicoId(String(o.medicoIdUsuario));
      })
      .catch(setError);
  }, []);

  const cargar = useCallback(() => {
    if (!fecha) return;
    const { desde, hasta } = rangoDeVista(vista, fecha);
    Promise.all([citas.listar({ desde, hasta, medicoId }), obtenerFechaSistema()])
      .then(([l, f]) => {
        setListado(l);
        setFechaSistema(f);
        setError(null);
      })
      .catch(setError);
  }, [vista, fecha, medicoId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // La semana es de un médico: si no hay uno elegido, toma el primero.
  function cambiarVista(v) {
    setVista(v);
    if (v === "semana" && !medicoId && opciones?.medicos.length) setMedicoId(String(opciones.medicos[0].medicoId));
  }

  const columnas = useMemo(() => {
    if (!opciones || !fecha) return [];
    const lista = listado?.items.filter((c) => c.estado !== "CANCELADA") ?? [];
    if (vista === "dia") {
      const medicos = medicoId ? opciones.medicos.filter((m) => String(m.medicoId) === medicoId) : opciones.medicos;
      return medicos.map((m) => ({
        clave: `m${m.medicoId}`,
        titulo: m.nombre,
        subtitulo: m.especialidad,
        fecha,
        medicoId: m.medicoId,
        citas: lista.filter((c) => c.medicoId === m.medicoId),
      }));
    }
    return diasDeVista("semana", fecha, opciones.dias).map((d) => ({
      clave: d,
      titulo: `${DIAS_SEMANA.find((x) => x.codigo === diaCodigo(d)).corto} ${fechaCorta(d).slice(0, 5)}`,
      fecha: d,
      medicoId: Number(medicoId),
      citas: lista.filter((c) => c.inicio.slice(0, 10) === d),
    }));
  }, [opciones, fecha, vista, medicoId, listado]);

  if (!opciones || !fechaSistema || !fecha) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  const editar = puede(P, "EDITAR");
  const crear = puede(P, "CREAR");
  const lista = franjas(opciones.horaInicio, opciones.horaFin, opciones.duracionMinutos);
  const pxMinuto = ALTO_FRANJA / opciones.duracionMinutos;
  const atiende = (d) => opciones.dias.includes(diaCodigo(d));
  const paso = vista === "dia" ? 1 : 7;
  const canceladas = listado?.items.filter((c) => c.estado === "CANCELADA") ?? [];

  const tituloPeriodo =
    vista === "dia"
      ? fechaLarga(fecha, true)
      : (() => {
          const { desde, hasta } = rangoDeVista("semana", fecha);
          return `Semana del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`;
        })();

  const alActualizar = (mensaje) => {
    setModal(null);
    setAviso(mensaje);
    cargar();
  };

  return (
    <Pagina
      acciones={
        crear &&
        opciones.medicos.length > 0 && (
          <Boton
            variante="primario"
            icono={Plus}
            onClick={() => setModal({ tipo: "nueva", inicial: { fecha, hora: "", medicoId: medicoId || "" } })}
          >
            Nueva cita
          </Boton>
        )
      }
    >
      <Tarjeta>
        <div className="filtros agenda-filtros">
          <Campo id="ag-vista" etiqueta="Vista">
            <select id="ag-vista" value={vista} onChange={(e) => cambiarVista(e.target.value)}>
              <option value="dia">Día</option>
              <option value="semana">Semana</option>
            </select>
          </Campo>
          <Campo id="ag-medico" etiqueta="Médico">
            <select id="ag-medico" value={medicoId} onChange={(e) => setMedicoId(e.target.value)}>
              {vista === "dia" && <option value="">Todos</option>}
              {opciones.medicos.map((m) => (
                <option key={m.medicoId} value={m.medicoId}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="ag-fecha" etiqueta="Fecha">
            <input id="ag-fecha" type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
          </Campo>
          <div className="filtros-acciones">
            <Boton icono={ChevronLeft} soloIcono onClick={() => setFecha(sumarDias(fecha, -paso))}>
              {vista === "dia" ? "Día anterior" : "Semana anterior"}
            </Boton>
            <Boton onClick={() => setFecha(fechaSistema.hoy)}>Hoy</Boton>
            <Boton icono={ChevronRight} soloIcono onClick={() => setFecha(sumarDias(fecha, paso))}>
              {vista === "dia" ? "Día siguiente" : "Semana siguiente"}
            </Boton>
          </div>
        </div>
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!modal && <MensajeError error={error} />}
      {opciones.medicos.length === 0 && (
        <Alerta tipo="aviso">No hay médicos activos. Agréguelos en Mantenimientos → Médicos.</Alerta>
      )}
      {vista === "dia" && !atiende(fecha) && (
        <Alerta tipo="info">No se atiende los {diaNombre(fecha)} (parámetro Días de atención).</Alerta>
      )}
      {listado?.truncado && (
        <Alerta tipo="aviso">
          Mostrando {listado.items.length} de {listado.totalFilas} citas; elija un médico para ver todas.
        </Alerta>
      )}

      {columnas.length > 0 && (
        <Tarjeta titulo={tituloPeriodo} subtitulo={`${opciones.horaInicio} a ${opciones.horaFin} · citas de ${opciones.duracionMinutos} min`} sinRelleno>
          <div className="agenda-contenedor">
            <div className="agenda" style={{ gridTemplateColumns: `64px repeat(${columnas.length}, minmax(150px, 1fr))` }}>
              <div className="agenda-esquina" />
              {columnas.map((col) => (
                <div key={col.clave} className={`agenda-encabezado ${col.fecha === fechaSistema.hoy ? "agenda-hoy" : ""}`}>
                  <strong>{col.titulo}</strong>
                  {col.subtitulo && <span className="suave">{col.subtitulo}</span>}
                </div>
              ))}

              <div className="agenda-horas">
                {lista.map((h) => (
                  <div key={h} className="agenda-hora" style={{ height: ALTO_FRANJA }}>
                    {h}
                  </div>
                ))}
              </div>

              {columnas.map((col) => {
                const habil = atiende(col.fecha);
                return (
                  <div key={col.clave} className={`agenda-columna ${habil ? "" : "agenda-cerrado"}`}>
                    {lista.map((h) => {
                      const disponible = crear && habil && !yaPaso(col.fecha, h, fechaSistema.ahora);
                      return disponible ? (
                        <button
                          key={h}
                          type="button"
                          className="agenda-franja agenda-franja-libre"
                          style={{ height: ALTO_FRANJA }}
                          aria-label={`Agendar ${fechaCorta(col.fecha)} ${h}${vista === "dia" ? ` con ${col.titulo}` : ""}`}
                          onClick={() =>
                            setModal({ tipo: "nueva", inicial: { fecha: col.fecha, hora: h, medicoId: String(col.medicoId) } })
                          }
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      ) : (
                        <div key={h} className="agenda-franja" style={{ height: ALTO_FRANJA }} />
                      );
                    })}
                    {col.citas.map((c) => {
                      const top = (minutos(horaDe(c.inicio)) - minutos(opciones.horaInicio)) * pxMinuto;
                      return (
                        <button
                          key={c.citaId}
                          type="button"
                          className={`agenda-cita agenda-cita-${c.estado.toLowerCase()}`}
                          style={{ top: Math.max(top, 0), height: Math.max(c.duracionMinutos * pxMinuto - 3, 20) }}
                          title={`${horaDe(c.inicio)}–${horaDe(c.fin)} ${c.pacienteNombre}${c.motivo ? ` · ${c.motivo}` : ""}`}
                          onClick={() => setModal({ tipo: "detalle", cita: c })}
                        >
                          <span className="agenda-cita-hora">
                            {horaDe(c.inicio)}–{horaDe(c.fin)}
                            {c.estado === "ATENDIDA" && " · Atendida"}
                          </span>
                          <span className="agenda-cita-paciente">{c.pacienteNombre}</span>
                          {c.motivo && <span className="agenda-cita-motivo">{c.motivo}</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </Tarjeta>
      )}

      {listado && (
        <Tarjeta titulo="Citas del período" subtitulo={`${listado.totalFilas} en total`} sinRelleno>
          <Tabla etiqueta="Citas del período" hayFilas={listado.items.length > 0} vacia="No hay citas en este período.">
            <thead>
              <tr>
                <th className="nowrap">Fecha</th>
                <th className="nowrap">Hora</th>
                <th>Paciente</th>
                <th>Médico</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((c) => (
                <tr key={c.citaId}>
                  <td className="nowrap">{fechaCorta(c.inicio)}</td>
                  <td className="nowrap">
                    {horaDe(c.inicio)}–{horaDe(c.fin)}
                  </td>
                  <td>
                    <strong>{c.pacienteNombre}</strong>
                  </td>
                  <td>{c.medicoNombre}</td>
                  <td>{c.estado === "CANCELADA" ? <span className="suave">{c.motivoCancelacion}</span> : (c.motivo ?? "")}</td>
                  <td>
                    <span className={`etiqueta etiqueta-${ESTADOS_CITA[c.estado].tipo}`}>{ESTADOS_CITA[c.estado].texto}</span>
                  </td>
                  <td>
                    <Boton tamano="chico" onClick={() => setModal({ tipo: "detalle", cita: c })}>
                      Ver
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          {canceladas.length > 0 && <p className="campo-ayuda agenda-nota">Las canceladas no ocupan horario en la agenda.</p>}
        </Tarjeta>
      )}

      {modal?.tipo === "nueva" && (
        <FormularioCita
          inicial={modal.inicial}
          opciones={opciones}
          fechaSistema={fechaSistema}
          alCerrar={() => setModal(null)}
          alGuardado={(c) => alActualizar(`Cita agendada: ${c.pacienteNombre}, ${fechaCorta(c.inicio)} a las ${horaDe(c.inicio)}.`)}
        />
      )}
      {modal?.tipo === "editar" && (
        <FormularioCita
          cita={modal.cita}
          opciones={opciones}
          fechaSistema={fechaSistema}
          alCerrar={() => setModal(null)}
          alGuardado={() => alActualizar("Cita actualizada.")}
        />
      )}
      {modal?.tipo === "detalle" && (
        <DetalleCita
          cita={modal.cita}
          editar={editar}
          hoy={fechaSistema.hoy}
          alCerrar={() => setModal(null)}
          alReprogramar={() => setModal({ tipo: "editar", cita: modal.cita })}
          alActualizado={alActualizar}
        />
      )}
    </Pagina>
  );
}

// Detalle de una cita, con reprogramar, cancelar (con motivo) y marcar atendida (EDITAR).
function DetalleCita({ cita: c, editar, hoy, alCerrar, alReprogramar, alActualizado }) {
  const { puede } = useSesion();
  const navigate = useNavigate();
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const programada = c.estado === "PROGRAMADA";
  const puedeAtender = programada && c.inicio.slice(0, 10) <= hoy;
  const pantallaExpediente = primeraPantalla(puede);
  // CLI-02: la atención de la cita; al guardarla, la cita queda ATENDIDA (F4B-1).
  const atender = () =>
    navigate(rutaExpediente("CLI-02", c.pacienteId), {
      state: { cita: { citaId: c.citaId, medicoId: c.medicoId, motivo: c.motivo ?? "" } },
    });

  async function ejecutar(accion, mensaje) {
    setError(null);
    setEnviando(true);
    try {
      await accion();
      alActualizado(mensaje);
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={`Cita de ${c.pacienteNombre}`}
      alCerrar={alCerrar}
      pie={
        !cancelando && (
          <>
            <Boton onClick={alCerrar}>Cerrar</Boton>
            {pantallaExpediente && (
              <Boton icono={FolderOpen} onClick={() => navigate(rutaExpediente(pantallaExpediente, c.pacienteId))}>
                Expediente
              </Boton>
            )}
            {puedeAtender && puede("CLI-02", "CREAR") && (
              <Boton variante="primario" icono={Stethoscope} disabled={enviando} onClick={atender}>
                Atender
              </Boton>
            )}
            {editar && programada && (
              <>
                <Boton variante="peligro" icono={CalendarX} disabled={enviando} onClick={() => setCancelando(true)}>
                  Cancelar cita
                </Boton>
                <Boton icono={Clock} disabled={enviando} onClick={alReprogramar}>
                  Reprogramar
                </Boton>
                {puedeAtender && (
                  <Boton
                    variante={puede("CLI-02", "CREAR") ? "secundario" : "primario"}
                    icono={CalendarCheck}
                    disabled={enviando}
                    onClick={() => ejecutar(() => citas.atender(c.citaId), "Cita marcada como atendida.")}
                  >
                    Marcar atendida
                  </Boton>
                )}
              </>
            )}
          </>
        )
      }
    >
      <dl className="pac-detalle">
        <dt>Paciente</dt>
        <dd>
          {c.pacienteNombre}
          {c.pacienteIdentificacion && <span className="suave"> · {c.pacienteIdentificacion}</span>}
        </dd>
        {c.pacienteTelefono && (
          <>
            <dt>Teléfono</dt>
            <dd>{c.pacienteTelefono}</dd>
          </>
        )}
        <dt>Médico</dt>
        <dd>{c.medicoNombre}</dd>
        <dt>Fecha y hora</dt>
        <dd>
          {fechaLarga(c.inicio.slice(0, 10), true)}, {horaDe(c.inicio)} a {horaDe(c.fin)}
        </dd>
        <dt>Motivo</dt>
        <dd>{c.motivo ?? <span className="suave">—</span>}</dd>
        <dt>Estado</dt>
        <dd>
          <span className={`etiqueta etiqueta-${ESTADOS_CITA[c.estado].tipo}`}>{ESTADOS_CITA[c.estado].texto}</span>
          {c.estado === "CANCELADA" && <span className="suave"> · {c.motivoCancelacion}</span>}
        </dd>
      </dl>
      {!programada && <p className="campo-ayuda">Una cita atendida o cancelada ya no cambia.</p>}

      {cancelando && (
        <form
          className="formulario pac-cancelar"
          onSubmit={(e) => {
            e.preventDefault();
            ejecutar(() => citas.cancelar(c.citaId, motivo.trim()), "Cita cancelada.");
          }}
        >
          <Campo id="cita-motivo-cancelacion" etiqueta="Motivo de la cancelación">
            <textarea id="cita-motivo-cancelacion" rows={2} value={motivo} maxLength={300} autoFocus
              onChange={(e) => setMotivo(e.target.value)} />
          </Campo>
          <div className="grupo-botones">
            <Boton onClick={() => setCancelando(false)}>Volver</Boton>
            <Boton type="submit" variante="peligro" disabled={enviando || !motivo.trim()}>
              {enviando ? "Cancelando…" : "Cancelar la cita"}
            </Boton>
          </div>
        </form>
      )}
      <MensajeError error={error} />
    </Modal>
  );
}

// Nueva cita (con búsqueda o alta del paciente) o reprogramación (cita: médico, fecha, hora,
// duración y motivo; el paciente no cambia).
function FormularioCita({ cita, inicial, opciones, fechaSistema, alCerrar, alGuardado }) {
  const { puede } = useSesion();
  const [paciente, setPaciente] = useState(
    cita ? { pacienteId: cita.pacienteId, nombre: cita.pacienteNombre, identificacion: cita.pacienteIdentificacion } : null
  );
  const [d, setD] = useState({
    medicoId: cita ? String(cita.medicoId) : (inicial.medicoId ?? ""),
    fecha: cita ? cita.inicio.slice(0, 10) : inicial.fecha,
    hora: cita ? horaDe(cita.inicio) : inicial.hora,
    duracion: String(cita ? cita.duracionMinutos : opciones.duracionMinutos),
    motivo: cita?.motivo ?? "",
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo, valor) => setD((x) => ({ ...x, [campo]: valor }));

  const horas = franjas(opciones.horaInicio, opciones.horaFin, 5);
  const duracion = Number(d.duracion);
  const errorDuracion = !/^\d+$/.test(d.duracion) || duracion < 5 || duracion > 240 ? "Entre 5 y 240 minutos." : null;
  const avisoDia = d.fecha && !opciones.dias.includes(diaCodigo(d.fecha)) ? `No se atiende los ${diaNombre(d.fecha)}.` : null;
  const avisoFin =
    d.hora && !errorDuracion && minutos(d.hora) + duracion > minutos(opciones.horaFin)
      ? `Terminaría después de las ${opciones.horaFin}.`
      : null;
  const avisoPasado = d.fecha && d.hora && yaPaso(d.fecha, d.hora, fechaSistema.ahora) ? "Esa fecha y hora ya pasaron." : null;
  const valido = paciente && d.medicoId && d.fecha && d.hora && !errorDuracion && !avisoDia && !avisoFin && !avisoPasado;

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    const datos = {
      medicoId: Number(d.medicoId),
      inicio: `${d.fecha}T${d.hora}`,
      duracionMinutos: duracion,
      motivo: d.motivo.trim() || null,
    };
    try {
      alGuardado(
        cita ? await citas.reprogramar(cita.citaId, datos) : await citas.crear({ ...datos, pacienteId: paciente.pacienteId })
      );
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={cita ? `Reprogramar cita de ${cita.pacienteNombre}` : "Nueva cita"} ancho="ancho" alCerrar={alCerrar}>
      <form className="formulario" noValidate onSubmit={guardar}>
        {!cita && (
          <BuscadorPaciente
            paciente={paciente}
            alElegir={setPaciente}
            crearPaciente={puede("PAC-01", "CREAR")}
            hoy={fechaSistema.hoy}
          />
        )}
        <div className="pac-rejilla">
          <Campo id="cita-medico" etiqueta="Médico">
            <select id="cita-medico" value={d.medicoId} onChange={(e) => cambiar("medicoId", e.target.value)}>
              <option value="">Seleccione…</option>
              {opciones.medicos.map((m) => (
                <option key={m.medicoId} value={m.medicoId}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="cita-fecha" etiqueta="Fecha" error={avisoDia}>
            <input id="cita-fecha" type="date" value={d.fecha} min={fechaSistema.hoy} onChange={(e) => cambiar("fecha", e.target.value)} />
          </Campo>
          <Campo id="cita-hora" etiqueta="Hora" error={avisoPasado ?? avisoFin}>
            <select id="cita-hora" value={d.hora} onChange={(e) => cambiar("hora", e.target.value)}>
              <option value="">Seleccione…</option>
              {horas.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="cita-duracion" etiqueta="Duración (minutos)" error={errorDuracion}>
            <input id="cita-duracion" type="number" inputMode="numeric" min={5} max={240} step={5} value={d.duracion}
              onChange={(e) => cambiar("duracion", e.target.value)} />
          </Campo>
          <Campo id="cita-motivo" etiqueta="Motivo (opcional)" className="pac-ancho-completo">
            <input id="cita-motivo" value={d.motivo} maxLength={300} onChange={(e) => cambiar("motivo", e.target.value)} />
          </Campo>
        </div>
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !valido}>
            {enviando ? "Guardando…" : cita ? "Guardar cambios" : "Agendar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

// Busca el paciente de la cita (con el VER de PAC-02) o lo crea ahí mismo (con PAC-01 · CREAR).
function BuscadorPaciente({ paciente, alElegir, crearPaciente, hoy }) {
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const [nuevo, setNuevo] = useState(false);

  function buscar() {
    setError(null);
    citas
      .buscarPacientes(texto)
      .then(setResultado)
      .catch(setError);
  }

  if (paciente)
    return (
      <div className="pac-elegido">
        <div>
          <span className="campo-ayuda">Paciente</span>
          <strong>{paciente.nombre}</strong>
          {paciente.identificacion && <span className="suave"> · {paciente.identificacion}</span>}
        </div>
        <Boton tamano="chico" onClick={() => alElegir(null)}>
          Cambiar
        </Boton>
      </div>
    );

  return (
    <div className="pac-buscar">
      <div className="pac-buscar-fila">
        <Campo id="cita-paciente" etiqueta="Paciente">
          <input
            id="cita-paciente"
            value={texto}
            placeholder="Nombre, identidad o teléfono"
            maxLength={100}
            autoFocus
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
        {crearPaciente && (
          <Boton icono={UserPlus} onClick={() => setNuevo(true)}>
            Nuevo paciente
          </Boton>
        )}
      </div>
      <MensajeError error={error} />
      {resultado && (
        <div className="pac-resultados" role="listbox" aria-label="Pacientes encontrados">
          {resultado.items.length === 0 && <p className="suave">No hay pacientes con esa búsqueda.</p>}
          {resultado.items.map((p) => (
            <button
              key={p.pacienteId}
              type="button"
              role="option"
              aria-selected="false"
              className="pac-resultado"
              onClick={() => alElegir({ pacienteId: p.pacienteId, nombre: `${p.nombres} ${p.apellidos}`, identificacion: p.identificacion })}
            >
              <strong>
                {p.nombres} {p.apellidos}
              </strong>
              <span className="suave">
                {[p.identificacion, fechaCorta(p.fechaNacimiento), p.telefono].filter(Boolean).join(" · ")}
              </span>
            </button>
          ))}
          {resultado.truncado && <p className="campo-ayuda">Hay más resultados: escriba más datos.</p>}
        </div>
      )}
      {nuevo && (
        <FormularioPaciente
          item={null}
          hoy={hoy}
          alCerrar={() => setNuevo(false)}
          alGuardado={(p) => {
            setNuevo(false);
            alElegir({ pacienteId: p.pacienteId, nombre: `${p.nombres} ${p.apellidos}`, identificacion: p.identificacion });
          }}
        />
      )}
    </div>
  );
}
