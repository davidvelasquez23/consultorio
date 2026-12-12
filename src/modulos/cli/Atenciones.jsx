import { Eye, FilePlus2, FileText, MessageSquarePlus, PackageMinus, Pencil, Pill, Plus, Printer, Receipt } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { atenciones as api, constancias as apiConstancias, recetas as apiRecetas } from "../../services/cli.js";
import { deshabilitadoSiInactivo } from "../pac/pac.js";
import Anular from "./Anular.jsx";
import {
  abrirImpresion,
  calcularImc,
  ESTADOS_DOCUMENTO,
  erroresDeSignos,
  fechaHora,
  signosAFormulario,
  signosParaEnviar,
  signosTomados,
  TIPOS_CONSTANCIA,
} from "./cli.js";
import FormularioReceta from "./FormularioReceta.jsx";
import { FormularioConstancia, FormularioNota, NotasYConstancias } from "./NotasConstancias.jsx";
import { useNotasConstancias } from "./useNotasConstancias.js";

const P = "CLI-02";
const vacio = <span className="suave">—</span>;

// CLI-02 Atenciones del paciente. Una atención puede venir de una cita (la agenda la manda en el
// state de la navegación); al guardarla, la cita queda ATENDIDA. Se edita solo el mismo día, por su
// médico o el administrador (F4B-5); no se anula (F4B-4). "Facturar" abre FAC-01 con la atención (paciente y
// médico salen de ella) e "Insumos usados" abre EGR-02 con la atención y su paciente (Fase 7). Desde el detalle se
// agregan notas aclaratorias y se emiten constancias e incapacidades (Fase 9A, NotasConstancias.jsx).
export default function Atenciones({ paciente }) {
  const { puede } = useSesion();
  const location = useLocation();
  const navigate = useNavigate();
  const [opciones, setOpciones] = useState(null);
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  // { tipo: "nueva" | "editar" | "detalle" | "receta" | "nota" | "constancia" | "anularConstancia", atencion?, cita?,
  //   tipoConstancia?, acciones?, constancia? }
  const [modalElegido, setModal] = useState(null);
  const citaPendiente = location.state?.cita ?? null;

  const cargar = useCallback(
    () =>
      api
        .listar(paciente.pacienteId)
        .then((l) => {
          setListado(l);
          setError(null);
        })
        .catch(setError),
    [paciente.pacienteId]
  );

  useEffect(() => {
    api.opciones().then(setOpciones).catch(setError);
    cargar();
  }, [cargar]);


  // Olvida la cita del state para que recargar la página no la vuelva a abrir.
  const olvidarCita = () => {
    if (citaPendiente) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  };

  if (!opciones || !listado) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  const imprimir = puede(P, "IMPRIMIR");
  // Fase 9D: a un paciente inactivo no se le registran atenciones, recetas, incapacidades, documentos ni consumos
  // (la base los rechaza).
  const siInactivo = deshabilitadoSiInactivo(paciente);
  // Viene de la agenda: abre la atención de esa cita hasta que se guarde o se cierre.
  const modal = modalElegido ?? (citaPendiente && puede(P, "CREAR") ? { tipo: "nueva", cita: citaPendiente } : null);

  return (
    <>
      {aviso && (
        <Alerta tipo="exito">
          {aviso.texto}
          {aviso.recetaId && puede("CLI-03", "IMPRIMIR") && (
            <div className="grupo-botones cli-aviso-acciones">
              <Boton tamano="chico" icono={Printer} onClick={() => abrirImpresion("receta", aviso.recetaId)}>
                Imprimir receta
              </Boton>
            </div>
          )}
          {aviso.constanciaId && imprimir && (
            <div className="grupo-botones cli-aviso-acciones">
              <Boton tamano="chico" icono={Printer} onClick={() => abrirImpresion("constancia", aviso.constanciaId)}>
                Imprimir
              </Boton>
            </div>
          )}
        </Alerta>
      )}
      <MensajeError error={error} />
      {listado.truncado && (
        <Alerta tipo="aviso">
          Mostrando las {listado.items.length} atenciones más recientes de {listado.totalFilas}; el historial muestra todas por rango de
          fechas.
        </Alerta>
      )}

      <Tarjeta
        titulo="Atenciones"
        subtitulo={`${listado.totalFilas} registradas`}
        sinRelleno
        acciones={
          puede(P, "CREAR") && (
            <Boton variante="primario" icono={Plus} {...siInactivo} onClick={() => setModal({ tipo: "nueva" })}>
              Nueva atención
            </Boton>
          )
        }
      >
        <Tabla etiqueta="Atenciones" hayFilas={listado.items.length > 0} vacia="El paciente no tiene atenciones.">
          <thead>
            <tr>
              <th className="nowrap">Fecha</th>
              <th>Médico</th>
              <th>Motivo</th>
              <th>Diagnóstico</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {listado.items.map((a) => (
              <tr key={a.atencionId}>
                <td className="nowrap">{fechaHora(a.fecha)}</td>
                <td>{a.medicoNombre}</td>
                <td>{a.motivo}</td>
                <td>{a.diagnostico ?? vacio}</td>
                <td>
                  <div className="grupo-botones cli-acciones">
                    <Boton tamano="chico" icono={Eye} onClick={() => setModal({ tipo: "detalle", atencion: a })}>
                      Ver
                    </Boton>
                    {a.puedeEditar && puede(P, "EDITAR") && (
                      <Boton tamano="chico" icono={Pencil} onClick={() => setModal({ tipo: "editar", atencion: a })}>
                        Editar
                      </Boton>
                    )}
                    {puede("CLI-03", "CREAR") && (
                      <Boton
                        tamano="chico"
                        icono={Pill}
                        {...siInactivo}
                        onClick={() => setModal({ tipo: "receta", atencion: a })}
                      >
                        Receta
                      </Boton>
                    )}
                    {puede("FAC-01", "CREAR") && (
                      <Boton
                        tamano="chico"
                        icono={Receipt}
                        {...siInactivo}
                        onClick={() => navigate(`/fac/FAC-01?atencion=${a.atencionId}`)}
                      >
                        Facturar
                      </Boton>
                    )}
                    {puede("EGR-02", "VER") && puede("EGR-02", "CREAR") && (
                      <Boton
                        tamano="chico"
                        icono={PackageMinus}
                        {...siInactivo}
                        onClick={() => navigate(`/egr/EGR-02?atencion=${a.atencionId}`)}
                      >
                        Insumos usados
                      </Boton>
                    )}
                    {imprimir && (
                      <Boton tamano="chico" icono={Printer} soloIcono onClick={() => abrirImpresion("atencion", a.atencionId)}>
                        Imprimir atención
                      </Boton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Tarjeta>

      {(modal?.tipo === "nueva" || modal?.tipo === "editar") && (
        <FormularioAtencion
          opciones={opciones}
          paciente={paciente}
          item={modal.atencion ?? null}
          cita={modal.cita ?? null}
          alCerrar={() => {
            setModal(null);
            olvidarCita();
          }}
          alGuardado={(a) => {
            setAviso({ texto: modal.atencion ? "Cambios guardados." : modal.cita ? "Atención guardada; la cita quedó atendida." : "Atención guardada." });
            setModal(modal.atencion ? null : { tipo: "detalle", atencion: a });
            olvidarCita();
            cargar();
          }}
        />
      )}

      {modal?.tipo === "detalle" && (
        <DetalleAtencion
          atencion={modal.atencion}
          signos={opciones.signos}
          alCerrar={() => setModal(null)}
          alEditar={() => setModal({ tipo: "editar", atencion: modal.atencion })}
          siInactivo={siInactivo}
          alReceta={() => setModal({ tipo: "receta", atencion: modal.atencion })}
          alNota={() => setModal({ tipo: "nota", atencion: modal.atencion })}
          alConstancia={(tipoConstancia, acciones) => setModal({ tipo: "constancia", atencion: modal.atencion, tipoConstancia, acciones })}
          alAnularConstancia={(constancia) => setModal({ tipo: "anularConstancia", atencion: modal.atencion, constancia })}
        />
      )}

      {modal?.tipo === "nota" && (
        <FormularioNota
          atencion={modal.atencion}
          alCerrar={() => setModal({ tipo: "detalle", atencion: modal.atencion })}
          alGuardado={() => {
            setAviso({ texto: "Nota aclaratoria agregada." });
            setModal({ tipo: "detalle", atencion: modal.atencion });
          }}
        />
      )}

      {modal?.tipo === "constancia" && (
        <FormularioConstancia
          tipo={modal.tipoConstancia}
          atencion={modal.atencion}
          paciente={paciente}
          acciones={modal.acciones}
          alCerrar={() => setModal({ tipo: "detalle", atencion: modal.atencion })}
          alGuardado={(c) => {
            setAviso({ texto: `${TIPOS_CONSTANCIA[c.tipo].texto} n.º ${c.numero} emitida.`, constanciaId: c.constanciaId });
            setModal({ tipo: "detalle", atencion: modal.atencion });
          }}
        />
      )}

      {modal?.tipo === "anularConstancia" && (
        <Anular
          titulo={`Anular ${TIPOS_CONSTANCIA[modal.constancia.tipo].texto.toLowerCase()} n.º ${modal.constancia.numero}`}
          descripcion="La anulada se conserva en el expediente y ya no se imprime."
          anular={(motivo) => apiConstancias.anular(modal.constancia.constanciaId, motivo)}
          alCerrar={() => setModal({ tipo: "detalle", atencion: modal.atencion })}
          alAnulado={() => {
            setAviso({ texto: `${TIPOS_CONSTANCIA[modal.constancia.tipo].texto} n.º ${modal.constancia.numero} anulada.` });
            setModal({ tipo: "detalle", atencion: modal.atencion });
          }}
        />
      )}

      {modal?.tipo === "receta" && (
        <FormularioReceta
          atencion={modal.atencion}
          alCerrar={() => setModal(null)}
          alGuardado={(r) => {
            setModal(null);
            setAviso({ texto: `Receta n.º ${r.numero} creada.`, recetaId: r.recetaId });
          }}
        />
      )}
    </>
  );
}

function FormularioAtencion({ opciones, paciente, item, cita, alCerrar, alGuardado }) {
  const { signos } = opciones;
  const ligado = opciones.medicoIdUsuario;
  const [d, setD] = useState({
    medicoId: String(item?.medicoId ?? ligado ?? cita?.medicoId ?? ""),
    motivo: item?.motivo ?? cita?.motivo ?? "",
    examen: item?.examen ?? "",
    diagnostico: item?.diagnostico ?? "",
    tratamiento: item?.tratamiento ?? "",
  });
  const [valores, setValores] = useState(() => signosAFormulario(signos, item?.signos));
  const [tocados, setTocados] = useState({});
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo, valor) => setD((x) => ({ ...x, [campo]: valor }));

  const errores = useMemo(() => erroresDeSignos(signos, valores), [signos, valores]);
  const imc = calcularImc(valores.peso, valores.talla);
  const medicoFijo = Boolean(item) || Boolean(ligado);
  const nombreMedico = item?.medicoNombre ?? opciones.medicos.find((m) => String(m.medicoId) === d.medicoId)?.nombre;
  const valido = d.motivo.trim() && d.medicoId && Object.keys(errores).length === 0;

  async function guardar(e) {
    e.preventDefault();
    setTocados(Object.fromEntries(signos.map((s) => [s.codigo, true])));
    if (!valido) return;
    setError(null);
    setEnviando(true);
    const datos = {
      motivo: d.motivo.trim(),
      signos: signosParaEnviar(signos, valores),
      examen: d.examen.trim() || null,
      diagnostico: d.diagnostico.trim() || null,
      tratamiento: d.tratamiento.trim() || null,
    };
    try {
      const a = item
        ? await api.editar(item.atencionId, datos)
        : await api.crear({ ...datos, pacienteId: paciente.pacienteId, medicoId: Number(d.medicoId), citaId: cita?.citaId ?? null });
      alGuardado(a);
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={item ? "Editar atención" : `Atención de ${paciente.nombres} ${paciente.apellidos}`}
      alCerrar={alCerrar}
      ancho="ancho"
    >
      <form className="formulario" noValidate onSubmit={guardar}>
        {cita && <Alerta tipo="info">Atención de la cita programada; al guardarla, la cita queda atendida.</Alerta>}
        {item && <Alerta tipo="info">La atención se puede editar solo hoy. El médico y el paciente no cambian.</Alerta>}

        <div className="pac-rejilla">
          <Campo id="at-medico" etiqueta="Médico" ayuda={!item && ligado ? "Su usuario está ligado a este médico." : null}>
            {medicoFijo ? (
              <input id="at-medico" value={nombreMedico ?? ""} readOnly />
            ) : (
              <select id="at-medico" value={d.medicoId} onChange={(e) => cambiar("medicoId", e.target.value)}>
                <option value="">Seleccione…</option>
                {opciones.medicos.map((m) => (
                  <option key={m.medicoId} value={m.medicoId}>
                    {m.nombre}
                    {m.especialidad ? ` · ${m.especialidad}` : ""}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <Campo id="at-motivo" etiqueta="Motivo de la consulta" className="pac-ancho-completo">
            <textarea id="at-motivo" rows={2} maxLength={1000} value={d.motivo} onChange={(e) => cambiar("motivo", e.target.value)} autoFocus />
          </Campo>
        </div>

        <fieldset className="cli-signos">
          <legend>Signos vitales (opcionales)</legend>
          <div className="cli-signos-rejilla">
            {signos.map((s) => (
              <Campo
                key={s.codigo}
                id={`at-${s.codigo}`}
                etiqueta={`${s.nombre} (${s.unidad})`}
                error={tocados[s.codigo] ? errores[s.codigo] : null}
              >
                <input
                  id={`at-${s.codigo}`}
                  inputMode={s.decimales ? "decimal" : "numeric"}
                  value={valores[s.codigo]}
                  maxLength={8}
                  onChange={(e) => setValores((v) => ({ ...v, [s.codigo]: e.target.value }))}
                  onBlur={() => setTocados((t) => ({ ...t, [s.codigo]: true }))}
                />
              </Campo>
            ))}
            <Campo id="at-imc" etiqueta="IMC (kg/m²)" ayuda="Se calcula con peso y talla.">
              <input id="at-imc" value={imc ?? ""} readOnly tabIndex={-1} />
            </Campo>
          </div>
        </fieldset>

        <Campo id="at-examen" etiqueta="Examen físico (opcional)">
          <textarea id="at-examen" rows={3} maxLength={4000} value={d.examen} onChange={(e) => cambiar("examen", e.target.value)} />
        </Campo>
        <Campo id="at-diagnostico" etiqueta="Diagnóstico (opcional)" ayuda="CIE-10 en texto libre.">
          <textarea id="at-diagnostico" rows={2} maxLength={1000} value={d.diagnostico} onChange={(e) => cambiar("diagnostico", e.target.value)} />
        </Campo>
        <Campo id="at-tratamiento" etiqueta="Tratamiento (opcional)">
          <textarea id="at-tratamiento" rows={3} maxLength={4000} value={d.tratamiento} onChange={(e) => cambiar("tratamiento", e.target.value)} />
        </Campo>

        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !d.motivo.trim() || !d.medicoId}>
            {enviando ? "Guardando…" : "Guardar atención"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

// Detalle de una atención (también se abre desde el historial, sin editar, crear receta, nota ni constancia, ni anular).
// siInactivo: propiedades que deshabilitan "Nueva receta" e "Incapacidad" si el paciente está inactivo (la nota
// aclaratoria y la constancia común se permiten).
export function DetalleAtencion({
  atencion: a,
  signos,
  siInactivo,
  alCerrar,
  alEditar,
  alReceta,
  alNota,
  alConstancia,
  alAnularConstancia,
}) {
  const { puede } = useSesion();
  const [recetas, setRecetas] = useState(null);
  const clinico = useNotasConstancias(a.atencionId);
  const acciones = clinico.datos?.acciones;
  const [error, setError] = useState(null);
  const verRecetas = puede("CLI-03", "VER");
  const imprimirReceta = puede("CLI-03", "IMPRIMIR");

  useEffect(() => {
    if (verRecetas) apiRecetas.listar({ atencionId: a.atencionId }).then((l) => setRecetas(l.items)).catch(setError);
  }, [a.atencionId, verRecetas]);

  const tomados = signosTomados(signos, a.signos);

  return (
    <Modal
      titulo={`Atención del ${fechaHora(a.fecha)}`}
      alCerrar={alCerrar}
      ancho="ancho"
      pie={
        <>
          <Boton onClick={alCerrar}>Cerrar</Boton>
          {puede(P, "IMPRIMIR") && (
            <Boton icono={Printer} onClick={() => abrirImpresion("atencion", a.atencionId)}>
              Imprimir atención
            </Boton>
          )}
          {alReceta && puede("CLI-03", "CREAR") && (
            <Boton icono={Pill} {...siInactivo} onClick={alReceta}>
              Nueva receta
            </Boton>
          )}
          {alNota && acciones?.puedeNota && puede(P, "EDITAR") && (
            <Boton icono={MessageSquarePlus} onClick={alNota}>
              Nota aclaratoria
            </Boton>
          )}
          {alConstancia && acciones?.puedeConstancia && puede(P, "CREAR") && (
            <Boton icono={FileText} onClick={() => alConstancia("CONSTANCIA", acciones)}>
              Constancia
            </Boton>
          )}
          {alConstancia && acciones?.puedeIncapacidad && puede(P, "CREAR") && (
            <Boton icono={FilePlus2} {...siInactivo} onClick={() => alConstancia("INCAPACIDAD", acciones)}>
              Incapacidad
            </Boton>
          )}
          {alEditar && a.puedeEditar && puede(P, "EDITAR") && (
            <Boton variante="primario" icono={Pencil} onClick={alEditar}>
              Editar
            </Boton>
          )}
        </>
      }
    >
      <dl className="pac-detalle">
        <dt>Médico</dt>
        <dd>{a.medicoNombre}</dd>
        <dt>Motivo</dt>
        <dd className="cli-texto">{a.motivo}</dd>
        <dt>Signos vitales</dt>
        <dd>
          {tomados.length ? (
            <ul className="cli-lista-signos">
              {tomados.map((s) => (
                <li key={s.codigo}>
                  <span className="suave">{s.nombre}:</span> {s.texto}
                </li>
              ))}
            </ul>
          ) : (
            vacio
          )}
        </dd>
        <dt>Examen físico</dt>
        <dd className="cli-texto">{a.examen ?? vacio}</dd>
        <dt>Diagnóstico</dt>
        <dd className="cli-texto">{a.diagnostico ?? vacio}</dd>
        <dt>Tratamiento</dt>
        <dd className="cli-texto">{a.tratamiento ?? vacio}</dd>
        {verRecetas && (
          <>
            <dt>Recetas</dt>
            <dd>
              {recetas === null
                ? "…"
                : recetas.length === 0
                  ? vacio
                  : recetas.map((r) => (
                      <div key={r.recetaId} className="cli-receta-detalle">
                        <span>
                          N.º {r.numero}: {r.lineas.map((l) => l.medicamento).join(", ")}{" "}
                          <span className={`etiqueta etiqueta-${ESTADOS_DOCUMENTO[r.estado].tipo}`}>{ESTADOS_DOCUMENTO[r.estado].texto}</span>
                        </span>
                        {r.estado === "VIGENTE" && imprimirReceta && (
                          <Boton tamano="chico" icono={Printer} onClick={() => abrirImpresion("receta", r.recetaId)}>
                            Imprimir receta
                          </Boton>
                        )}
                      </div>
                    ))}
            </dd>
          </>
        )}
        {clinico.ver && <NotasYConstancias datos={clinico.datos} alAnular={alAnularConstancia} />}
      </dl>
      <MensajeError error={error ?? clinico.error} />
      {alEditar && !a.puedeEditar && puede(P, "EDITAR") && (
        <p className="campo-ayuda">
          La atención se edita solo el mismo día, por su médico o el administrador.
        </p>
      )}
    </Modal>
  );
}
