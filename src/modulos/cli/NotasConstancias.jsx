import { Ban, ClipboardCopy, Printer } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { constancias as apiConstancias, notas as apiNotas } from "../../services/cli.js";
import {
  abrirImpresion,
  conDiagnostico,
  constanciaParaEnviar,
  errorDeConstancia,
  ESTADOS_DOCUMENTO,
  fechaHora,
  finIncapacidad,
  MAXIMO_TEXTO_CLINICO,
  PLANTILLAS_CONSTANCIA,
  resumenConstancia,
  textoPlantilla,
  TIPOS_CONSTANCIA,
} from "./cli.js";

const P = "CLI-02";
const vacio = <span className="suave">—</span>;

// Fase 9A. Notas aclaratorias (CLI-02 · EDITAR): solo para atenciones de días anteriores, por el médico de la atención
// o el administrador; no se editan ni se anulan. Constancias e incapacidades (CLI-02 · CREAR): las emite un médico
// ligado y activo, a su nombre; la incapacidad, solo el médico de la atención y para atenciones de los últimos 7 días.
// Se anulan con motivo (CLI-02 · ANULAR) por quien las emitió o el administrador, y se imprimen (IMP-04) si están
// vigentes. La base vuelve a validar todo; aquí solo se muestra lo que se puede hacer.

// Filas de la lista de definiciones del detalle de la atención.
export function NotasYConstancias({ datos, alAnular }) {
  const { puede } = useSesion();
  if (!datos)
    return (
      <>
        <dt>Notas aclaratorias</dt>
        <dd>…</dd>
      </>
    );
  return (
    <>
      <dt>Notas aclaratorias</dt>
      <dd>
        {datos.notas.length === 0
          ? vacio
          : datos.notas.map((n) => (
              <div key={n.notaAclaratoriaId} className="cli-nota">
                <span className="suave">
                  {fechaHora(n.fecha)} · {n.autor}
                </span>
                <div className="cli-texto">{n.texto}</div>
              </div>
            ))}
      </dd>
      <dt>Constancias</dt>
      <dd>
        {datos.constancias.length === 0
          ? vacio
          : datos.constancias.map((c) => (
              <div key={c.constanciaId} className="cli-receta-detalle">
                <span>
                  {TIPOS_CONSTANCIA[c.tipo].texto} n.º {c.numero} · {c.medicoNombre}: {resumenConstancia(c)}{" "}
                  <span className={`etiqueta etiqueta-${ESTADOS_DOCUMENTO[c.estado].tipo}`}>{ESTADOS_DOCUMENTO[c.estado].texto}</span>
                  {c.estado === "ANULADA" && <span className="suave"> · {c.motivoAnulacion}</span>}
                </span>
                {c.estado === "VIGENTE" && (
                  <span className="grupo-botones">
                    {puede(P, "IMPRIMIR") && (
                      <Boton tamano="chico" icono={Printer} onClick={() => abrirImpresion("constancia", c.constanciaId)}>
                        Imprimir
                      </Boton>
                    )}
                    {alAnular && c.puedeAnular && puede(P, "ANULAR") && (
                      <Boton tamano="chico" icono={Ban} onClick={() => alAnular(c)}>
                        Anular
                      </Boton>
                    )}
                  </span>
                )}
              </div>
            ))}
      </dd>
    </>
  );
}

export function FormularioNota({ atencion, alCerrar, alGuardado }) {
  const [texto, setTexto] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      alGuardado(await apiNotas.crear({ atencionId: atencion.atencionId, texto: texto.trim() }));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Nota aclaratoria · atención del ${fechaHora(atencion.fecha)}`} alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        <Alerta tipo="info">La nota aclaratoria no se edita ni se anula después de guardarla.</Alerta>
        <Campo id="nota-texto" etiqueta="Nota" ayuda={`${texto.length} de ${MAXIMO_TEXTO_CLINICO} caracteres.`}>
          <textarea id="nota-texto" rows={6} maxLength={MAXIMO_TEXTO_CLINICO} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
        </Campo>
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !texto.trim()}>
            {enviando ? "Guardando…" : "Guardar nota"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

// tipo: CONSTANCIA o INCAPACIDAD. acciones: { inicioMinimo, inicioMaximo } de la API.
export function FormularioConstancia({ tipo, atencion, paciente, acciones, alCerrar, alGuardado }) {
  const [d, setD] = useState({ tipo, texto: "", diasReposo: "", fechaInicio: acciones.inicioMinimo });
  const [plantilla, setPlantilla] = useState("BLANCO");
  const [tocado, setTocado] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo, valor) => setD((x) => ({ ...x, [campo]: valor }));
  const incapacidad = tipo === "INCAPACIDAD";
  const invalido = errorDeConstancia(d, acciones);
  const fin = incapacidad ? finIncapacidad(d.fechaInicio, d.diasReposo) : null;

  function elegirPlantilla(codigo) {
    setPlantilla(codigo);
    cambiar("texto", textoPlantilla(codigo, paciente, atencion));
  }

  async function guardar(e) {
    e.preventDefault();
    setTocado(true);
    if (invalido) return;
    setError(null);
    setEnviando(true);
    try {
      alGuardado(await apiConstancias.crear(constanciaParaEnviar(atencion.atencionId, d)));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`${TIPOS_CONSTANCIA[tipo].titulo} · atención del ${fechaHora(atencion.fecha)}`} alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        <Alerta tipo="info">
          Se emite a nombre del médico ligado a su usuario. No se edita: si tiene un error, se anula y se emite otra.
        </Alerta>
        {incapacidad ? (
          <div className="pac-rejilla">
            <Campo id="con-dias" etiqueta="Días de reposo" ayuda="De 1 a 90.">
              <input id="con-dias" inputMode="numeric" maxLength={2} value={d.diasReposo} onChange={(e) => cambiar("diasReposo", e.target.value)} autoFocus />
            </Campo>
            <Campo id="con-inicio" etiqueta="Desde" ayuda="De la fecha de la atención a 7 días después.">
              <input
                id="con-inicio"
                type="date"
                min={acciones.inicioMinimo}
                max={acciones.inicioMaximo}
                value={d.fechaInicio}
                onChange={(e) => cambiar("fechaInicio", e.target.value)}
              />
            </Campo>
            <Campo id="con-fin" etiqueta="Hasta">
              <input id="con-fin" value={fin ? fechaHora(fin).slice(0, 10) : ""} readOnly tabIndex={-1} />
            </Campo>
          </div>
        ) : (
          <Campo id="con-plantilla" etiqueta="Plantilla" ayuda="Llena el texto con los datos del paciente; se puede editar antes de guardar.">
            <select id="con-plantilla" value={plantilla} onChange={(e) => elegirPlantilla(e.target.value)}>
              {PLANTILLAS_CONSTANCIA.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <Campo
          id="con-texto"
          etiqueta={incapacidad ? "Texto (opcional)" : "Texto"}
          ayuda={`${d.texto.length} de ${MAXIMO_TEXTO_CLINICO} caracteres.`}
        >
          <textarea
            id="con-texto"
            rows={8}
            maxLength={MAXIMO_TEXTO_CLINICO}
            value={d.texto}
            onChange={(e) => cambiar("texto", e.target.value)}
            autoFocus={!incapacidad}
          />
        </Campo>
        {incapacidad && atencion.diagnostico && (
          <div className="grupo-botones">
            <Boton tamano="chico" icono={ClipboardCopy} onClick={() => cambiar("texto", conDiagnostico(d.texto, atencion.diagnostico))}>
              Copiar diagnóstico
            </Boton>
          </div>
        )}
        {tocado && invalido && <Alerta tipo="error">{invalido}</Alerta>}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Emitiendo…" : `Emitir ${TIPOS_CONSTANCIA[tipo].texto.toLowerCase()}`}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
