import { ImageOff, ImageUp, RefreshCw, RotateCcw, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import {
  editarConsultorio,
  guardarColores,
  obtenerConsultorio,
  quitarLogo,
  restaurarColores,
  subirLogo,
} from "../../services/cfg.js";
import { NEGRO, textoSobre } from "../../tema/colores.js";
import { errorDeImagen, normalizarColor } from "./cfg.js";

const P = "CFG-01";

const datosDe = (c) => ({
  nombre: c.nombre ?? "",
  direccion: c.direccion ?? "",
  telefonos: c.telefonos ?? "",
  correo: c.correo ?? "",
  rtn: c.rtn ?? "",
  leyendaFactura: c.leyendaFactura ?? "",
  leyendaRecibo: c.leyendaRecibo ?? "",
});

// CFG-01 Datos del consultorio: datos generales, logos (login y factura) y colores empresariales.
export default function Consultorio() {
  const { puede } = useSesion();
  const [consultorio, setConsultorio] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    obtenerConsultorio().then(setConsultorio).catch(setError);
  }, []);

  if (!consultorio) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  const editar = puede(P, "EDITAR");
  return (
    <Pagina>
      {!editar && <Alerta tipo="info">Puede consultar estos datos, pero no tiene permiso para cambiarlos.</Alerta>}
      <DatosGenerales consultorio={consultorio} editar={editar} alGuardar={setConsultorio} />
      <Tarjeta titulo="Logos" subtitulo="PNG o JPEG de hasta 512 KB.">
        <div className="cfg-logos">
          <EditorLogo
            tipo="login"
            titulo="Logo de login y menú"
            ayuda="Se muestra en la pantalla de ingreso y en el menú lateral."
            imagen={consultorio.logoLogin}
            editar={editar}
            alCambiar={setConsultorio}
          />
          <EditorLogo
            tipo="factura"
            titulo="Logo de factura"
            ayuda="Se imprime en la factura solo si el parámetro Logo en la factura está en SI."
            imagen={consultorio.logoFactura}
            editar={editar}
            alCambiar={setConsultorio}
          />
        </div>
      </Tarjeta>
      <Colores consultorio={consultorio} editar={editar} alGuardar={setConsultorio} />
    </Pagina>
  );
}

// ---------- Datos generales ----------

function DatosGenerales({ consultorio, editar, alGuardar }) {
  const [datos, setDatos] = useState(() => datosDe(consultorio));
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => {
    setAviso(null);
    setDatos({ ...datos, [campo]: e.target.value });
  };
  const cambiado = JSON.stringify(datos) !== JSON.stringify(datosDe(consultorio));

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setEnviando(true);
    try {
      const c = await editarConsultorio({
        ...datos,
        rtn: datos.rtn.trim() || null,
        correo: datos.correo.trim() || null,
      });
      alGuardar(c);
      setDatos(datosDe(c));
      setAviso("Datos guardados.");
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta titulo="Datos generales" subtitulo="Aparecen en el login, las impresiones y la factura.">
      <form className="formulario" onSubmit={enviar} noValidate>
        <fieldset className="cfg-fieldset" disabled={!editar || enviando}>
          <div className="cfg-rejilla">
            <Campo id="c-nombre" etiqueta="Nombre del consultorio" className="cfg-ancho-completo">
              <input id="c-nombre" value={datos.nombre} onChange={cambiar("nombre")} maxLength={150} />
            </Campo>
            <Campo id="c-direccion" etiqueta="Dirección" className="cfg-ancho-completo">
              <input id="c-direccion" value={datos.direccion} onChange={cambiar("direccion")} maxLength={300} />
            </Campo>
            <Campo id="c-telefonos" etiqueta="Teléfonos">
              <input id="c-telefonos" value={datos.telefonos} onChange={cambiar("telefonos")} maxLength={100} />
            </Campo>
            <Campo id="c-correo" etiqueta="Correo">
              <input id="c-correo" type="email" value={datos.correo} onChange={cambiar("correo")} maxLength={150} />
            </Campo>
            <Campo id="c-rtn" etiqueta="RTN" ayuda="14 dígitos, sin guiones.">
              <input
                id="c-rtn"
                inputMode="numeric"
                value={datos.rtn}
                onChange={(e) => {
                  setAviso(null);
                  setDatos({ ...datos, rtn: e.target.value.replace(/\D/g, "") });
                }}
                maxLength={14}
              />
            </Campo>
            <Campo id="c-leyenda-factura" etiqueta="Leyenda de la factura" className="cfg-ancho-completo"
              ayuda="Texto libre. El texto del pie de la factura SAR está pendiente con el contador.">
              <textarea id="c-leyenda-factura" rows={2} value={datos.leyendaFactura} onChange={cambiar("leyendaFactura")} maxLength={500} />
            </Campo>
            <Campo id="c-leyenda-recibo" etiqueta="Leyenda del recibo interno" className="cfg-ancho-completo">
              <textarea id="c-leyenda-recibo" rows={2} value={datos.leyendaRecibo} onChange={cambiar("leyendaRecibo")} maxLength={500} />
            </Campo>
          </div>
        </fieldset>
        {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
        <MensajeError error={error} />
        {editar && (
          <div className="grupo-botones">
            <Boton type="submit" variante="primario" icono={Save} disabled={!cambiado || enviando}>
              {enviando ? "Guardando…" : "Guardar datos"}
            </Boton>
            <Boton disabled={!cambiado || enviando} onClick={() => setDatos(datosDe(consultorio))}>
              Descartar cambios
            </Boton>
          </div>
        )}
      </form>
    </Tarjeta>
  );
}

// ---------- Logos ----------

function EditorLogo({ tipo, titulo, ayuda, imagen, editar, alCambiar }) {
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
    e.target.value = ""; // permite elegir el mismo archivo otra vez
    if (!archivo) return;
    const problema = errorDeImagen(archivo);
    if (problema) {
      setError(new Error(problema));
      return;
    }
    ejecutar(() => subirLogo(tipo, archivo));
  }

  return (
    <div className="cfg-logo">
      <h3>{titulo}</h3>
      <p className="campo-ayuda">{ayuda}</p>
      <div className="cfg-logo-marco">
        {imagen ? (
          <img src={imagen} alt={titulo} />
        ) : (
          <span className="cfg-logo-vacio">
            <ImageOff size={28} aria-hidden="true" />
            Sin logo
          </span>
        )}
      </div>
      {editar && (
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
            {enviando ? "Subiendo…" : imagen ? "Cambiar" : "Subir logo"}
          </Boton>
          {imagen && (
            <Boton variante="peligro" icono={Trash2} disabled={enviando} onClick={() => setConfirmarQuitar(true)}>
              Quitar
            </Boton>
          )}
        </div>
      )}
      <MensajeError error={error} />
      {confirmarQuitar && (
        <Modal
          titulo="Quitar logo"
          alCerrar={() => setConfirmarQuitar(false)}
          pie={
            <>
              <Boton onClick={() => setConfirmarQuitar(false)} autoFocus>
                Cancelar
              </Boton>
              <Boton
                variante="peligro"
                onClick={() => {
                  setConfirmarQuitar(false);
                  ejecutar(() => quitarLogo(tipo));
                }}
              >
                Quitar
              </Boton>
            </>
          }
        >
          <p>¿Quitar el {titulo.toLowerCase()}?</p>
        </Modal>
      )}
    </div>
  );
}

// ---------- Colores empresariales ----------

function Colores({ consultorio, editar, alGuardar }) {
  const [primario, setPrimario] = useState(consultorio.colorPrimario);
  const [secundario, setSecundario] = useState(consultorio.colorSecundario);
  const [error, setError] = useState(null);
  const [guardado, setGuardado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const p = normalizarColor(primario);
  const s = normalizarColor(secundario);
  const validos = p !== null && s !== null;
  const cambiado = validos && (p !== consultorio.colorPrimario || s !== consultorio.colorSecundario);
  const esPredeterminado =
    consultorio.colorPrimario === consultorio.colorPrimarioPredeterminado &&
    consultorio.colorSecundario === consultorio.colorSecundarioPredeterminado;

  async function ejecutar(accion, mensaje) {
    setError(null);
    setGuardado(null);
    setEnviando(true);
    try {
      const c = await accion();
      alGuardar(c);
      setPrimario(c.colorPrimario);
      setSecundario(c.colorSecundario);
      setGuardado(mensaje);
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  // Variables solo para la vista previa (los valores vienen del formulario, no son fijos).
  const vista = validos
    ? {
        "--vista-primario": p,
        "--vista-texto-primario": textoSobre(p),
        "--vista-secundario": s,
        "--vista-texto-secundario": textoSobre(s),
      }
    : undefined;

  return (
    <Tarjeta
      titulo="Colores empresariales"
      subtitulo="El primario se usa en el menú y los botones principales; el secundario en encabezados y acentos. El color del texto se calcula solo."
    >
      <div className="cfg-colores">
        <div className="formulario">
          <SelectorColor id="color-primario" etiqueta="Color primario" valor={primario} alCambiar={setPrimario} editar={editar && !enviando} />
          <SelectorColor id="color-secundario" etiqueta="Color secundario" valor={secundario} alCambiar={setSecundario} editar={editar && !enviando} />
          {guardado && (
            <Alerta tipo="exito">
              {guardado}{" "}
              <button type="button" className="boton-enlace" onClick={() => window.location.reload()}>
                <RefreshCw size={14} aria-hidden="true" /> Recargar ahora
              </button>
            </Alerta>
          )}
          <MensajeError error={error} />
          {editar && (
            <div className="grupo-botones">
              <Boton
                variante="primario"
                icono={Save}
                disabled={!cambiado || enviando}
                onClick={() => ejecutar(() => guardarColores(p, s), "Colores guardados. Se aplican al recargar la página.")}
              >
                Guardar colores
              </Boton>
              <Boton
                icono={RotateCcw}
                disabled={enviando || esPredeterminado}
                onClick={() => ejecutar(restaurarColores, "Colores predeterminados restaurados. Se aplican al recargar la página.")}
              >
                Restaurar colores predeterminados
              </Boton>
            </div>
          )}
          <p className="campo-ayuda">
            Predeterminados: primario {consultorio.colorPrimarioPredeterminado} y secundario{" "}
            {consultorio.colorSecundarioPredeterminado}.
          </p>
        </div>

        <div className="cfg-vista" style={vista} aria-label="Vista previa de los colores">
          <div className="cfg-vista-titulo">Vista previa</div>
          {validos ? (
            <div className="cfg-vista-app">
              <div className="cfg-vista-menu">
                <span className="cfg-vista-marca">{consultorio.nombre}</span>
                <span className="cfg-vista-opcion activa">Usuarios</span>
                <span className="cfg-vista-opcion">Roles</span>
              </div>
              <div className="cfg-vista-cuerpo">
                <div className="cfg-vista-encabezado">Encabezado de impresión</div>
                <div className="cfg-vista-tarjeta">
                  <span>Texto normal de una pantalla.</span>
                  <span className="cfg-vista-boton">Botón principal</span>
                </div>
              </div>
            </div>
          ) : (
            <Alerta tipo="aviso">Escriba los dos colores con el formato #RRGGBB para ver la vista previa.</Alerta>
          )}
        </div>
      </div>
    </Tarjeta>
  );
}

function SelectorColor({ id, etiqueta, valor, alCambiar, editar }) {
  const normal = normalizarColor(valor);
  return (
    <Campo id={id} etiqueta={etiqueta} error={normal ? null : "Use el formato #RRGGBB."}>
      <div className="cfg-selector-color">
        <input
          type="color"
          aria-label={`${etiqueta}: selector`}
          value={(normal ?? NEGRO).toLowerCase()}
          onChange={(e) => alCambiar(e.target.value.toUpperCase())}
          disabled={!editar}
        />
        <input
          id={id}
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          onBlur={() => normal && alCambiar(normal)}
          maxLength={7}
          spellCheck={false}
          disabled={!editar}
        />
      </div>
    </Campo>
  );
}
