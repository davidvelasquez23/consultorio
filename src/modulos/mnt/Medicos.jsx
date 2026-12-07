import { ImageOff, ImageUp, PenLine, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { medicos } from "../../services/cat.js";
import { errorDeImagen } from "../cfg/cfg.js";
import { nombreMedico, opcional } from "./mnt.js";
import PantallaCatalogo, { FormularioModal } from "./PantallaCatalogo.jsx";

const vacio = <span className="suave">—</span>;

function FormularioMedico({ item, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState({
    titulo: item?.titulo ?? "",
    nombre: item?.nombre ?? "",
    especialidad: item?.especialidad ?? "",
    numeroColegiacion: item?.numeroColegiacion ?? "",
    telefono: item?.telefono ?? "",
  });
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value });

  return (
    <FormularioModal
      titulo={item ? `Editar ${item.nombreMostrar}` : "Nuevo médico"}
      valido={datos.nombre.trim() !== ""}
      alCerrar={alCerrar}
      alEnviar={() =>
        alGuardar({
          titulo: opcional(datos.titulo),
          nombre: datos.nombre.trim(),
          especialidad: opcional(datos.especialidad),
          numeroColegiacion: opcional(datos.numeroColegiacion),
          telefono: opcional(datos.telefono),
        })
      }
    >
      <div className="mnt-rejilla mnt-rejilla-titulo">
        <Campo id="m-titulo" etiqueta="Título (opcional)" ayuda="Dr., Dra.">
          <input id="m-titulo" value={datos.titulo} onChange={cambiar("titulo")} maxLength={20} list="m-titulos" autoFocus />
          <datalist id="m-titulos">
            <option value="Dr." />
            <option value="Dra." />
          </datalist>
        </Campo>
        <Campo id="m-nombre" etiqueta="Nombre">
          <input id="m-nombre" value={datos.nombre} onChange={cambiar("nombre")} maxLength={150} />
        </Campo>
      </div>
      {datos.nombre.trim() && <p className="campo-ayuda">En las impresiones: {nombreMedico(datos.titulo, datos.nombre)}</p>}
      <div className="mnt-rejilla">
        <Campo id="m-especialidad" etiqueta="Especialidad (opcional)">
          <input id="m-especialidad" value={datos.especialidad} onChange={cambiar("especialidad")} maxLength={100} />
        </Campo>
        <Campo id="m-colegiacion" etiqueta="N.º de colegiación (opcional)" ayuda="Único si se llena.">
          <input id="m-colegiacion" value={datos.numeroColegiacion} onChange={cambiar("numeroColegiacion")} maxLength={30} />
        </Campo>
      </div>
      <Campo id="m-telefono" etiqueta="Teléfono (opcional)">
        <input id="m-telefono" value={datos.telefono} onChange={cambiar("telefono")} maxLength={50} />
      </Campo>
      {!item && <Alerta tipo="info">La firma y el sello se suben después de guardar, con el botón "Firma y sello".</Alerta>}
    </FormularioModal>
  );
}

// Una imagen (firma o sello): vista previa, subir o cambiar, y quitar con confirmación.
function EditorImagen({ medicoId, tipo, titulo, imagen, editar, alCambiar }) {
  const entrada = useRef(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [confirmarQuitar, setConfirmarQuitar] = useState(false);

  async function ejecutar(accion) {
    setError(null);
    setEnviando(true);
    try {
      alCambiar(await accion());
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  function alElegir(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    const problema = errorDeImagen(archivo);
    if (problema) {
      setError(new Error(problema));
      return;
    }
    ejecutar(() => medicos.subirImagen(medicoId, tipo, archivo));
  }

  return (
    <div className="mnt-imagen">
      <h3>{titulo}</h3>
      <div className="mnt-imagen-marco">
        {imagen ? (
          <img src={imagen} alt={titulo} />
        ) : (
          <span className="mnt-imagen-vacia">
            <ImageOff size={26} aria-hidden="true" />
            Sin {titulo.toLowerCase()}
          </span>
        )}
      </div>
      {editar && !confirmarQuitar && (
        <div className="grupo-botones">
          <input
            ref={entrada}
            type="file"
            accept="image/png,image/jpeg"
            className="visualmente-oculto"
            tabIndex={-1}
            aria-hidden="true"
            onChange={alElegir}
          />
          <Boton icono={ImageUp} disabled={enviando} onClick={() => entrada.current?.click()}>
            {enviando ? "Subiendo…" : imagen ? "Cambiar" : "Subir"}
          </Boton>
          {imagen && (
            <Boton variante="peligro" icono={Trash2} disabled={enviando} onClick={() => setConfirmarQuitar(true)}>
              Quitar
            </Boton>
          )}
        </div>
      )}
      {confirmarQuitar && (
        <Alerta tipo="aviso">
          ¿Quitar la {titulo.toLowerCase()}?
          <div className="grupo-botones mnt-confirmar">
            <Boton tamano="chico" onClick={() => setConfirmarQuitar(false)}>
              Cancelar
            </Boton>
            <Boton
              tamano="chico"
              variante="peligro"
              onClick={() => {
                setConfirmarQuitar(false);
                ejecutar(() => medicos.quitarImagen(medicoId, tipo));
              }}
            >
              Quitar
            </Boton>
          </div>
        </Alerta>
      )}
      <MensajeError error={error} />
    </div>
  );
}

// Firma y sello de un médico, para las impresiones clínicas.
function ImagenesMedico({ medicoId, alCerrar }) {
  const { puede } = useSesion();
  const [medico, setMedico] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    medicos.obtener(medicoId).then(setMedico).catch(setError);
  }, [medicoId]);

  const editar = puede("MNT-01", "EDITAR");
  return (
    <Modal
      titulo={medico ? `Firma y sello de ${medico.nombreMostrar}` : "Firma y sello"}
      ancho="ancho"
      alCerrar={alCerrar}
      pie={<Boton onClick={alCerrar}>Cerrar</Boton>}
    >
      <MensajeError error={error} />
      {medico && (
        <>
          <p className="campo-ayuda">PNG o JPEG de hasta 512 KB. Se usan en recetas y constancias.</p>
          <div className="mnt-imagenes">
            <EditorImagen medicoId={medicoId} tipo="firma" titulo="Firma" imagen={medico.firma} editar={editar} alCambiar={setMedico} />
            <EditorImagen medicoId={medicoId} tipo="sello" titulo="Sello" imagen={medico.sello} editar={editar} alCambiar={setMedico} />
          </div>
        </>
      )}
    </Modal>
  );
}

// MNT-01 Médicos.
export default function Medicos() {
  const [imagenes, setImagenes] = useState(null); // { medicoId, recargar }

  return (
    <>
      <PantallaCatalogo
        codigo="MNT-01"
        singular="médico"
        plural="Médicos"
        servicio={medicos}
        idDe={(m) => m.medicoId}
        nombreDe={(m) => m.nombreMostrar}
        placeholder="Nombre, especialidad o colegiación"
        columnas={[
          { titulo: "Nombre", celda: (m) => <strong>{m.nombreMostrar}</strong> },
          { titulo: "Especialidad", celda: (m) => m.especialidad ?? vacio },
          { titulo: "Colegiación", celda: (m) => m.numeroColegiacion ?? vacio, clase: "nowrap" },
          { titulo: "Teléfono", celda: (m) => m.telefono ?? vacio, clase: "nowrap" },
          { titulo: "Usuario", celda: (m) => m.nombreUsuario ?? vacio, clase: "nowrap" },
          {
            titulo: "Firma y sello",
            celda: (m) => (
              <>
                <span className={`etiqueta ${m.tieneFirma ? "etiqueta-exito" : "etiqueta-neutra"}`}>Firma</span>
                <span className={`etiqueta ${m.tieneSello ? "etiqueta-exito" : "etiqueta-neutra"}`}>Sello</span>
              </>
            ),
            clase: "nowrap",
          },
        ]}
        accionesExtra={(m, recargar) => (
          <Boton tamano="chico" icono={PenLine} onClick={() => setImagenes({ medicoId: m.medicoId, recargar })}>
            Firma y sello
          </Boton>
        )}
        formulario={(p) => <FormularioMedico {...p} />}
      />
      {imagenes && (
        <ImagenesMedico
          medicoId={imagenes.medicoId}
          alCerrar={() => {
            imagenes.recargar();
            setImagenes(null);
          }}
        />
      )}
    </>
  );
}
