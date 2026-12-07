import { Ban, Download, Eye, Upload } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { adjuntos as api, atenciones as apiAtenciones } from "../../services/cli.js";
import Anular from "./Anular.jsx";
import { ESTADOS_DOCUMENTO, errorDeAdjunto, fechaHora, tamanoLegible } from "./cli.js";

const P = "CLI-04";
const vacio = <span className="suave">—</span>;

// CLI-04 Adjuntos: PDF, JPG o PNG de hasta 10 MB. El archivo nunca es público: se descarga por la
// API con permiso, y cada descarga queda en la bitácora (F4B-9). "Ver" lo abre en otra pestaña con la
// sesión (nunca un enlace público) y queda en la bitácora como VER. Se anulan con motivo y el archivo
// se conserva (también se puede descargar el anulado).
export default function Adjuntos({ paciente }) {
  const { puede } = useSesion();
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [modal, setModal] = useState(null); // { tipo: "subir" } | { tipo: "anular", adjunto }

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
    cargar();
  }, [cargar]);

  async function descargar(a) {
    setError(null);
    try {
      const blob = await api.archivo(a.adjuntoId);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = a.nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err);
    }
  }

  async function ver(a) {
    setError(null);
    // La pestaña se abre antes de esperar (si no, el navegador la bloquea) y recibe el archivo después.
    const pestana = window.open("", "_blank");
    try {
      const blob = await api.ver(a.adjuntoId);
      const url = URL.createObjectURL(blob);
      if (pestana) pestana.location.href = url;
      else window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60000);
    } catch (err) {
      pestana?.close();
      setError(err);
    }
  }

  if (!listado) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  return (
    <>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />
      {listado.truncado && (
        <Alerta tipo="aviso">
          Mostrando los {listado.items.length} adjuntos más recientes de {listado.totalFilas}.
        </Alerta>
      )}
      <Tarjeta
        titulo="Adjuntos"
        subtitulo="Resultados de laboratorio, imágenes y documentos del paciente."
        sinRelleno
        acciones={
          puede(P, "CREAR") && (
            <Boton variante="primario" icono={Upload} onClick={() => setModal({ tipo: "subir" })}>
              Subir archivo
            </Boton>
          )
        }
      >
        <Tabla etiqueta="Adjuntos" hayFilas={listado.items.length > 0} vacia="El paciente no tiene adjuntos.">
          <thead>
            <tr>
              <th>Archivo</th>
              <th>Descripción</th>
              <th className="nowrap">Atención</th>
              <th className="nowrap">Tamaño</th>
              <th className="nowrap">Subido</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {listado.items.map((a) => (
              <tr key={a.adjuntoId} className={a.estado === "ANULADO" ? "cli-inactivo" : ""}>
                <td>
                  <strong>{a.nombreArchivo}</strong>
                </td>
                <td>
                  {a.descripcion ?? vacio}
                  {a.estado === "ANULADO" && <div className="suave">Anulado: {a.motivoAnulacion}</div>}
                </td>
                <td className="nowrap">{a.atencionFecha ? fechaHora(a.atencionFecha).slice(0, 10) : vacio}</td>
                <td className="nowrap">{tamanoLegible(a.tamanoBytes)}</td>
                <td className="nowrap">{fechaHora(a.fechaCreacion)}</td>
                <td>
                  <span className={`etiqueta etiqueta-${ESTADOS_DOCUMENTO[a.estado].tipo}`}>{ESTADOS_DOCUMENTO[a.estado].texto}</span>
                </td>
                <td>
                  <div className="grupo-botones cli-acciones">
                    {puede(P, "VER") && (
                      <Boton tamano="chico" icono={Eye} onClick={() => ver(a)}>
                        Ver
                      </Boton>
                    )}
                    <Boton tamano="chico" icono={Download} onClick={() => descargar(a)}>
                      Descargar
                    </Boton>
                    {a.estado === "VIGENTE" && puede(P, "ANULAR") && (
                      <Boton tamano="chico" variante="peligro" icono={Ban} onClick={() => setModal({ tipo: "anular", adjunto: a })}>
                        Anular
                      </Boton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Tarjeta>

      {modal?.tipo === "subir" && (
        <SubirAdjunto
          paciente={paciente}
          alCerrar={() => setModal(null)}
          alSubido={(a) => {
            setAviso(`Archivo ${a.nombreArchivo} subido.`);
            setModal(null);
            cargar();
          }}
        />
      )}
      {modal?.tipo === "anular" && (
        <Anular
          titulo={`Anular ${modal.adjunto.nombreArchivo}`}
          descripcion="El archivo se conserva y queda marcado como anulado, con su motivo."
          anular={(motivo) => api.anular(modal.adjunto.adjuntoId, motivo)}
          alCerrar={() => setModal(null)}
          alAnulado={() => {
            setAviso("Adjunto anulado.");
            setModal(null);
            cargar();
          }}
        />
      )}
    </>
  );
}

function SubirAdjunto({ paciente, alCerrar, alSubido }) {
  const { puede } = useSesion();
  const [archivo, setArchivo] = useState(null);
  const [descripcion, setDescripcion] = useState("");
  const [atencionId, setAtencionId] = useState("");
  const [atenciones, setAtenciones] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const verAtenciones = puede("CLI-02", "VER");

  useEffect(() => {
    if (verAtenciones) apiAtenciones.listar(paciente.pacienteId).then((l) => setAtenciones(l.items)).catch(setError);
  }, [paciente.pacienteId, verAtenciones]);

  const errorArchivo = archivo ? errorDeAdjunto(archivo) : null;

  async function subir(e) {
    e.preventDefault();
    if (!archivo || errorArchivo) return;
    setError(null);
    setEnviando(true);
    try {
      alSubido(await api.subir({ pacienteId: paciente.pacienteId, atencionId: atencionId || null, descripcion, archivo }));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Subir archivo" alCerrar={alCerrar}>
      <form className="formulario" noValidate onSubmit={subir}>
        <Campo id="adj-archivo" etiqueta="Archivo" error={errorArchivo} ayuda="PDF, JPG o PNG, hasta 10 MB.">
          <input
            id="adj-archivo"
            type="file"
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            autoFocus
          />
        </Campo>
        <Campo id="adj-descripcion" etiqueta="Descripción (opcional)">
          <input
            id="adj-descripcion"
            value={descripcion}
            maxLength={300}
            placeholder="Hemograma, radiografía de tórax…"
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </Campo>
        {verAtenciones && (
          <Campo id="adj-atencion" etiqueta="Atención (opcional)">
            <select id="adj-atencion" value={atencionId} onChange={(e) => setAtencionId(e.target.value)} disabled={!atenciones}>
              <option value="">Sin atención</option>
              {(atenciones ?? []).map((a) => (
                <option key={a.atencionId} value={a.atencionId}>
                  {fechaHora(a.fecha)} · {a.motivo.slice(0, 60)}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" icono={Upload} disabled={enviando || !archivo || Boolean(errorArchivo)}>
            {enviando ? "Subiendo…" : "Subir"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
