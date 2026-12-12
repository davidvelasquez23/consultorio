import { Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { atenciones, constancias, historial, recetas } from "../../services/cli.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { fechaCorta } from "../cfg/cfg.js";
import { edad } from "../pac/pac.js";
import { fechaHora, PAPELES, resumenConstancia, signosDeImpresion, TIPOS_ANTECEDENTE, TIPOS_CONSTANCIA, tipoDeArchivo } from "./cli.js";
import "./Impresion.css";

// Cada impresión se pide una vez (POST: queda en la bitácora con su permiso IMPRIMIR).
const PEDIR = {
  receta: (id) => recetas.imprimir(id),
  atencion: (id) => atenciones.imprimir(id),
  expediente: (id, p) => historial.imprimir({ pacienteId: id, desde: p.get("desde"), hasta: p.get("hasta") }),
  constancia: (id) => constancias.imprimir(id),
};

const TITULOS = { receta: "Receta", atencion: "Atención", expediente: "Expediente clínico", constancia: "Constancia médica" };

// IMP-01 Receta, IMP-02 Atención (con sus notas aclaratorias, recetas y adjuntos; con "Solo la nota", la nota de
// consulta con sus notas aclaratorias), IMP-03 Expediente por rango, IMP-04 Constancia o incapacidad (con la firma y
// el sello del médico; la anulada no se imprime: la API la rechaza). Pestaña propia, fuera del
// layout; carta o media carta; encabezado con el logo del login y los colores del consultorio; sin montos.
export default function Impresion() {
  const { tipo, id } = useParams();
  const [params] = useSearchParams();
  const [datos, setDatos] = useState(null);
  const [hoy, setHoy] = useState(null);
  const [error, setError] = useState(null);
  const [papel, setPapel] = useState(tipo === "receta" ? "media" : "carta");
  const [soloNota, setSoloNota] = useState(false);
  const pedido = useRef(false);
  const pedir = PEDIR[tipo];

  useEffect(() => {
    // StrictMode monta dos veces en desarrollo: una sola entrada en la bitácora
    if (pedido.current || !pedir) return;
    pedido.current = true;
    Promise.all([pedir(Number(id), params), obtenerFechaSistema()])
      .then(([d, f]) => {
        setDatos(d);
        setHoy(f.hoy);
        document.title = `${tipo === "constancia" ? TIPOS_CONSTANCIA[d.constancia.tipo].titulo : TITULOS[tipo]} · ${d.paciente.nombre}`;
      })
      .catch(setError);
  }, [pedir, tipo, id, params]);

  const tamano = PAPELES.find((p) => p.codigo === papel).tamano;
  const titulo =
    tipo === "atencion" && soloNota
      ? "Nota de consulta"
      : tipo === "constancia" && datos
        ? TIPOS_CONSTANCIA[datos.constancia.tipo].titulo
        : TITULOS[tipo];

  return (
    <div className={`imp imp-${papel}`}>
      <style>{`@page { size: ${tamano}; margin: 12mm; }`}</style>
      <div className="imp-barra">
        <label htmlFor="imp-papel">Papel</label>
        <select id="imp-papel" value={papel} onChange={(e) => setPapel(e.target.value)}>
          {PAPELES.map((p) => (
            <option key={p.codigo} value={p.codigo}>
              {p.nombre}
            </option>
          ))}
        </select>
        {tipo === "atencion" && (
          <label className="imp-casilla">
            <input type="checkbox" checked={soloNota} onChange={(e) => setSoloNota(e.target.checked)} />
            Solo la nota
          </label>
        )}
        <Boton variante="primario" icono={Printer} disabled={!datos} onClick={() => window.print()}>
          Imprimir
        </Boton>
        <Boton icono={X} onClick={() => window.close()}>
          Cerrar
        </Boton>
      </div>

      {!pedir && <MensajeError error={{ message: "La impresión no existe." }} />}
      {error && <MensajeError error={error} />}
      {pedir && !datos && !error && <div className="cargando">Cargando…</div>}
      {datos && (
        <article className="imp-hoja">
          <Encabezado e={datos.encabezado} titulo={titulo} />
          {tipo === "receta" && <Receta d={datos} hoy={hoy} />}
          {tipo === "atencion" && <NotaConsulta d={datos} hoy={hoy} soloNota={soloNota} />}
          {tipo === "expediente" && <Expediente d={datos} hoy={hoy} />}
          {tipo === "constancia" && <Constancia d={datos} hoy={hoy} />}
        </article>
      )}
    </div>
  );
}

export function Encabezado({ e, titulo }) {
  return (
    <header className="imp-encabezado">
      {e.logo && <img className="imp-logo" src={`data:${e.logo.tipoMime};base64,${e.logo.base64}`} alt="" />}
      <div className="imp-consultorio">
        <strong className="imp-consultorio-nombre">{e.nombre}</strong>
        {e.direccion && <span>{e.direccion}</span>}
        {(e.telefonos || e.correo) && <span>{[e.telefonos && `Tel. ${e.telefonos}`, e.correo].filter(Boolean).join(" · ")}</span>}
      </div>
      <h1 className="imp-titulo">{titulo}</h1>
    </header>
  );
}

function Paciente({ p, hoy, extra }) {
  return (
    <section className="imp-paciente">
      <div>
        <span className="imp-etiqueta">Paciente</span> <strong>{p.nombre}</strong>
      </div>
      <div>
        <span className="imp-etiqueta">Edad</span> {edad(p.fechaNacimiento, hoy)} ({fechaCorta(p.fechaNacimiento)})
        <span className="imp-etiqueta imp-separado">Sexo</span> {p.sexo === "F" ? "Femenino" : "Masculino"}
        {p.tipoSangre && (
          <>
            <span className="imp-etiqueta imp-separado">Sangre</span> {p.tipoSangre}
          </>
        )}
      </div>
      {p.identificacion && (
        <div>
          <span className="imp-etiqueta">Identificación</span> {p.identificacion}
        </div>
      )}
      {extra}
    </section>
  );
}

// Firma del médico (receta, nota de consulta y constancia): la imagen si la tiene; si no, línea para firmar a mano.
// La constancia lleva además el sello, si el médico lo tiene.
function Firma({ m }) {
  return (
    <footer className="imp-firma">
      {m.sello && <img className="imp-sello-imagen" src={`data:${m.sello.tipoMime};base64,${m.sello.base64}`} alt="Sello del médico" />}
      {m.firma ? (
        <img className="imp-firma-imagen" src={`data:${m.firma.tipoMime};base64,${m.firma.base64}`} alt="Firma del médico" />
      ) : (
        <div className="imp-firma-linea" />
      )}
      <strong>{m.nombre}</strong>
      {m.especialidad && <span>{m.especialidad}</span>}
      {m.numeroColegiacion && <span>Colegiación n.º {m.numeroColegiacion}</span>}
    </footer>
  );
}

// IMP-01
function Receta({ d, hoy }) {
  const r = d.receta;
  return (
    <>
      <Paciente
        p={d.paciente}
        hoy={hoy}
        extra={
          <div>
            <span className="imp-etiqueta">Fecha</span> {fechaHora(r.fecha).slice(0, 10)}
            <span className="imp-etiqueta imp-separado">Receta n.º</span> {r.numero}
          </div>
        }
      />
      <section className="imp-seccion">
        <h2 className="imp-rp">Rp.</h2>
        <ol className="imp-receta">
          {r.lineas.map((l) => (
            <li key={l.orden}>
              <strong>{l.medicamento}</strong>
              {l.presentacion && <> · {l.presentacion}</>}
              {l.cantidad != null && <span className="imp-cantidad"> (cantidad: {l.cantidad})</span>}
              <div>{l.indicaciones}</div>
              {l.duracion && <div className="imp-suave">Duración: {l.duracion}</div>}
            </li>
          ))}
        </ol>
      </section>
      <Firma m={d.medico} />
    </>
  );
}

function Alergias({ lista }) {
  if (!lista?.length) return null;
  return (
    <div className="imp-alergias">
      <strong>Alergias:</strong> {lista.map((a) => a.descripcion).join(", ")}
    </div>
  );
}

function Atencion({ a }) {
  const signos = signosDeImpresion(a.signos);
  return (
    <>
      <dl className="imp-datos">
        <dt>Motivo</dt>
        <dd>{a.motivo}</dd>
        {signos.length > 0 && (
          <>
            <dt>Signos vitales</dt>
            <dd>{signos.map((s) => `${s.nombre}: ${s.texto}`).join(" · ")}</dd>
          </>
        )}
        {a.examen && (
          <>
            <dt>Examen físico</dt>
            <dd>{a.examen}</dd>
          </>
        )}
        {a.diagnostico && (
          <>
            <dt>Diagnóstico</dt>
            <dd>{a.diagnostico}</dd>
          </>
        )}
        {a.tratamiento && (
          <>
            <dt>Tratamiento</dt>
            <dd>{a.tratamiento}</dd>
          </>
        )}
      </dl>
      {a.notas?.length > 0 && (
        <div className="imp-notas">
          <h4>Notas aclaratorias</h4>
          {a.notas.map((n, i) => (
            <p key={i}>
              <span className="imp-suave">
                {fechaHora(n.fecha)} · {n.autor}:
              </span>{" "}
              {n.texto}
            </p>
          ))}
        </div>
      )}
    </>
  );
}

// Receta dentro de una atención (IMP-02 e IMP-03). La anulada es una sola línea, sin medicamentos.
function RecetaResumen({ r }) {
  if (r.estado === "ANULADA")
    return (
      <p className="imp-receta-resumen imp-suave">
        Receta n.º {r.numero} anulada: {r.motivoAnulacion}
      </p>
    );
  return (
    <div className="imp-receta-resumen">
      <strong>Receta n.º {r.numero}</strong>
      <ul>
        {r.lineas.map((l) => (
          <li key={l.orden}>
            {l.medicamento}
            {l.presentacion && ` · ${l.presentacion}`}: {l.indicaciones}
            {l.duracion && ` · ${l.duracion}`}
            {l.cantidad != null && ` · cantidad: ${l.cantidad}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

// IMP-02. Con soloNota no van recetas ni adjuntos (la API los manda igual; solo no se muestran).
function NotaConsulta({ d, hoy, soloNota }) {
  const a = d.atencion;
  return (
    <>
      <Paciente
        p={d.paciente}
        hoy={hoy}
        extra={
          <div>
            <span className="imp-etiqueta">Fecha</span> {fechaHora(a.fecha)}
            <span className="imp-etiqueta imp-separado">Médico</span> {a.medico.nombre}
          </div>
        }
      />
      <Alergias lista={d.alergias} />
      <section className="imp-seccion">
        <Atencion a={a} />
      </section>
      {!soloNota && d.recetas?.length > 0 && (
        <section className="imp-seccion">
          <h2>Recetas</h2>
          {d.recetas.map((r) => (
            <RecetaResumen key={r.numero} r={r} />
          ))}
        </section>
      )}
      {!soloNota && d.adjuntos?.length > 0 && (
        <section className="imp-seccion">
          <h2>Adjuntos</h2>
          <ul className="imp-lista">
            {d.adjuntos.map((x, i) => (
              <li key={i}>
                {x.nombreArchivo} · {tipoDeArchivo(x.tipoMime)} · {fechaHora(x.fecha).slice(0, 10)}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Firma m={d.medico} />
    </>
  );
}

// IMP-03
function Expediente({ d, hoy }) {
  const alergias = d.antecedentes.filter((a) => a.tipo === "ALERGIA" && a.vigente);
  return (
    <>
      <Paciente
        p={d.paciente}
        hoy={hoy}
        extra={
          <div>
            <span className="imp-etiqueta">Período</span> {fechaCorta(d.desde)} al {fechaCorta(d.hasta)}
          </div>
        }
      />
      <Alergias lista={alergias} />

      <section className="imp-seccion">
        <h2>Antecedentes</h2>
        {d.antecedentes.length === 0 ? (
          <p className="imp-suave">Sin antecedentes registrados.</p>
        ) : (
          <ul className="imp-lista">
            {d.antecedentes.map((a, i) => (
              <li key={i}>
                <span className="imp-etiqueta">{TIPOS_ANTECEDENTE.find((t) => t.codigo === a.tipo)?.nombre}</span> {a.descripcion}
                {a.notas && <span className="imp-suave"> · {a.notas}</span>}
                {!a.vigente && <span className="imp-suave"> (no vigente)</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="imp-seccion">
        <h2>Atenciones</h2>
        {d.atenciones.length === 0 && <p className="imp-suave">Sin atenciones en el período.</p>}
        {d.atenciones.map((a) => (
          <div key={a.atencionId} className="imp-atencion">
            <h3>
              {fechaHora(a.fecha)} · {a.medico.nombre}
            </h3>
            <Atencion a={a} />
            {a.recetas.map((r) => (
              <RecetaResumen key={r.numero} r={r} />
            ))}
          </div>
        ))}
      </section>

      {d.constancias?.length > 0 && (
        <section className="imp-seccion">
          <h2>Constancias e incapacidades</h2>
          <ul className="imp-lista">
            {d.constancias.map((c) => (
              <li key={c.numero}>
                {c.estado === "ANULADA" ? (
                  <span className="imp-suave">
                    {TIPOS_CONSTANCIA[c.tipo].texto} n.º {c.numero} anulada: {c.motivoAnulacion}
                  </span>
                ) : (
                  <>
                    {fechaHora(c.fecha).slice(0, 10)} · {TIPOS_CONSTANCIA[c.tipo].texto} n.º {c.numero} · {c.medico}
                    {c.tipo === "INCAPACIDAD" && ` · ${resumenConstancia(c)}`}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.adjuntos.length > 0 && (
        <section className="imp-seccion">
          <h2>Adjuntos</h2>
          <ul className="imp-lista">
            {d.adjuntos.map((a, i) => (
              <li key={i}>
                {fechaHora(a.fecha).slice(0, 10)} · {a.nombreArchivo}
                {a.descripcion && ` · ${a.descripcion}`}
                {a.estado === "ANULADO" && <span className="imp-suave"> (anulado)</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// IMP-04. Sin montos.
function Constancia({ d, hoy }) {
  const c = d.constancia;
  return (
    <>
      <Paciente
        p={d.paciente}
        hoy={hoy}
        extra={
          <div>
            <span className="imp-etiqueta">Fecha</span> {fechaHora(c.fecha).slice(0, 10)}
            <span className="imp-etiqueta imp-separado">N.º</span> {c.numero}
            <span className="imp-etiqueta imp-separado">Atención del</span> {fechaHora(c.atencionFecha).slice(0, 10)}
          </div>
        }
      />
      {c.tipo === "INCAPACIDAD" && (
        <section className="imp-seccion imp-incapacidad">
          <div>
            <span className="imp-etiqueta">Días de reposo</span> <strong>{c.diasReposo}</strong>
            <span className="imp-etiqueta imp-separado">Desde</span> {fechaCorta(c.fechaInicio)}
            <span className="imp-etiqueta imp-separado">Hasta</span> {fechaCorta(c.fechaFin)}
          </div>
        </section>
      )}
      {c.texto && (
        <section className="imp-seccion">
          <p className="imp-texto-constancia">{c.texto}</p>
        </section>
      )}
      <Firma m={d.medico} />
    </>
  );
}
