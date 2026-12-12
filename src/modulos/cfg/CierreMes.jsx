import { Eye, Lock, LockOpen } from "lucide-react";
import { useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { cierreMes as api } from "../../services/cfg.js";
import Anular from "../cli/Anular.jsx";
import { Cifras, Etiqueta } from "../rep/Comunes.jsx";
import { UtilidadFotoCuerpo } from "../rep/Cuerpos.jsx";
import { cantidad, fechaHora, valor } from "../rep/rep.js";
import {
  ACCIONES_HISTORIAL,
  cantidadDeAvisos,
  mensajeCierre,
  mensajeReapertura,
  textoMes,
  textoMesDeFecha,
  tituloFoto,
} from "./cierre.js";

const P = "CFG-05";
const vacio = <span className="suave">—</span>;

// CFG-05 Cierre de mes (Fase 9C), general para toda la empresa. Se cierra en orden, solo meses terminados, con la
// vista previa de REP-03 del mes (se guarda como foto) y los avisos que no impiden cerrar (cajas abiertas,
// existencias negativas). Solo se reabre el último mes cerrado, con motivo; al volver a cerrarlo hay versión y foto
// nuevas. El historial guarda cada acción y la foto de cada cierre.
export default function CierreMes() {
  const { puede } = useSesion();
  const [estado, setEstado] = useState(null);
  const [historial, setHistorial] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  // { tipo: "cerrar" } | { tipo: "reabrir" } | { tipo: "foto", foto }
  const [modal, setModal] = useState(null);

  useEffect(() => {
    Promise.all([api.estado(), api.historial()])
      .then(([e, h]) => {
        setEstado(e);
        setHistorial(h);
      })
      .catch(setError);
  }, []);

  async function recargar(mensaje) {
    setModal(null);
    setAviso(mensaje);
    setError(null);
    try {
      const [e, h] = await Promise.all([api.estado(), api.historial()]);
      setEstado(e);
      setHistorial(h);
    } catch (err) {
      setError(err);
    }
  }

  async function verFoto(id) {
    setError(null);
    try {
      setModal({ tipo: "foto", foto: await api.foto(id) });
    } catch (err) {
      setError(err);
    }
  }

  if (!estado && !error) return <div className="cargando">Cargando…</div>;

  const siguiente = estado?.siguiente;
  const reabrible = estado?.reabrible;

  return (
    <Pagina>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {estado && (
        <Tarjeta
          titulo="Estado"
          subtitulo="El cierre es para toda la empresa: todas las sucursales a la vez."
          acciones={
            <>
              {reabrible && puede(P, "ANULAR") && (
                <Boton icono={LockOpen} onClick={() => setModal({ tipo: "reabrir" })}>
                  Reabrir {textoMes(reabrible.anio, reabrible.mes)}
                </Boton>
              )}
              {puede(P, "EDITAR") && (
                <Boton
                  variante="primario"
                  icono={Lock}
                  disabled={!estado.puedeCerrar}
                  onClick={() => setModal({ tipo: "cerrar" })}
                >
                  Cerrar {textoMes(siguiente.anio, siguiente.mes)}
                </Boton>
              )}
            </>
          }
        >
          <dl className="cierre-datos">
            <dt>Último mes cerrado</dt>
            <dd>{estado.ultimoCerrado ? textoMesDeFecha(estado.ultimoCerrado) : "Ninguno"}</dd>
            <dt>Siguiente por cerrar</dt>
            <dd>{textoMes(siguiente.anio, siguiente.mes)}</dd>
          </dl>
          {estado.ultimoCerrado && (
            <p className="suave">
              Los meses hasta {textoMesDeFecha(estado.ultimoCerrado)} están cerrados: no se registran, editan ni anulan
              operaciones con fecha en ellos.
            </p>
          )}
          {!estado.puedeCerrar && estado.motivoNoCierra && <Alerta tipo="info">{estado.motivoNoCierra}</Alerta>}
        </Tarjeta>
      )}

      {estado?.vistaPrevia && (
        <Tarjeta
          titulo={`Vista previa de ${textoMes(siguiente.anio, siguiente.mes)}`}
          subtitulo="REP-03 del mes, consolidado y por sucursal. Al cerrar se guarda como la foto oficial del mes."
        >
          <AvisosCierre avisos={estado.avisos} />
          <UtilidadFotoCuerpo foto={estado.vistaPrevia} />
        </Tarjeta>
      )}

      {historial && (
        <Tarjeta titulo="Historial" subtitulo="Cada cierre guarda su foto; una reapertura, su motivo." sinRelleno>
          {historial.truncado && (
            <Alerta tipo="aviso">
              Mostrando {cantidad(historial.items.length)} de {cantidad(historial.totalFilas)} acciones (las más recientes).
            </Alerta>
          )}
          <Tabla etiqueta="Historial de cierres" hayFilas={historial.items.length > 0} vacia="Todavía no se ha cerrado ningún mes.">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Mes</th>
                <th>Acción</th>
                <th className="centro">Versión</th>
                <th>Usuario</th>
                <th>Motivo</th>
                <th className="centro">Foto</th>
              </tr>
            </thead>
            <tbody>
              {historial.items.map((h) => (
                <tr key={h.cierreMesHistorialId}>
                  <td className="nowrap">{fechaHora(h.fecha)}</td>
                  <td className="nowrap">{textoMes(h.anio, h.mes)}</td>
                  <td>
                    <Etiqueta mapa={ACCIONES_HISTORIAL} codigo={h.accion} />
                  </td>
                  <td className="centro">{h.version}</td>
                  <td>{h.usuario}</td>
                  <td>{h.motivo ?? vacio}</td>
                  <td className="centro">
                    {h.accion === "CIERRE" && (
                      <Boton tamano="chico" icono={Eye} onClick={() => verFoto(h.cierreMesHistorialId)}>
                        Ver foto
                      </Boton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {modal?.tipo === "cerrar" && (
        <ConfirmarCierre estado={estado} alCerrar={() => setModal(null)} alCerrado={() => recargar(mensajeCierre(siguiente))} />
      )}
      {modal?.tipo === "reabrir" && (
        <Anular
          titulo={`Reabrir el mes ${textoMes(reabrible.anio, reabrible.mes)}`}
          descripcion="Se vuelve a poder registrar, editar y anular operaciones con fecha en ese mes. Al cerrarlo de nuevo se guarda una versión nueva de la foto; las anteriores quedan en el historial."
          etiqueta="Motivo de la reapertura"
          textoBoton="Reabrir mes"
          icono={LockOpen}
          anular={(motivo) => api.reabrir(reabrible.anio, reabrible.mes, motivo)}
          alCerrar={() => setModal(null)}
          alAnulado={() => recargar(mensajeReapertura(reabrible))}
        />
      )}
      {modal?.tipo === "foto" && (
        <Modal titulo={tituloFoto(modal.foto)} alCerrar={() => setModal(null)} ancho="ancho">
          <p className="suave">
            Cerró {modal.foto.usuario} · {fechaHora(modal.foto.fecha)}. Es REP-03 del mes tal como estaba al cerrarlo.
          </p>
          <UtilidadFotoCuerpo foto={modal.foto.foto} />
        </Modal>
      )}
    </Pagina>
  );
}

// Confirmación: el mes, sus totales y los avisos. No se escribe nada.
function ConfirmarCierre({ estado, alCerrar, alCerrado }) {
  const { siguiente, vistaPrevia, avisos } = estado;
  const t = vistaPrevia.consolidado;
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function cerrar() {
    setError(null);
    setEnviando(true);
    try {
      await api.cerrar(siguiente.anio, siguiente.mes);
      alCerrado();
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={`Cerrar el mes ${textoMes(siguiente.anio, siguiente.mes)}`}
      alCerrar={alCerrar}
      ancho="ancho"
      pie={
        <>
          <Boton onClick={alCerrar}>Volver</Boton>
          <Boton variante="primario" icono={Lock} disabled={enviando} onClick={cerrar}>
            Cerrar mes
          </Boton>
        </>
      }
    >
      <p>
        Después de cerrarlo no se registran, editan ni anulan operaciones con fecha en {textoMes(siguiente.anio, siguiente.mes)}{" "}
        en ninguna sucursal. Se guarda la foto de REP-03 con estos totales.
      </p>
      <MensajeError error={error} />
      <Cifras
        items={[
          { etiqueta: "Ingresos", valor: valor(t.ingresos), nota: "Sin ISV ni anulados" },
          { etiqueta: "Gastos manuales", valor: valor(t.gastosManuales) },
          { etiqueta: "Compras", valor: valor(t.compras) },
          { etiqueta: "Utilidad", valor: valor(t.utilidad), destacada: true },
        ]}
      />
      <AvisosCierre avisos={avisos} />
    </Modal>
  );
}

// Lo que conviene revisar antes de cerrar; no lo impide.
function AvisosCierre({ avisos }) {
  if (cantidadDeAvisos(avisos) === 0) return null;
  const cajas = avisos.cajasAbiertas ?? [];
  const negativas = avisos.existenciasNegativas ?? [];
  return (
    <section className="cierre-avisos">
      <Alerta tipo="aviso">Revise estos avisos antes de cerrar. No impiden el cierre.</Alerta>
      {cajas.length > 0 && (
        <>
          <h3 className="cierre-subtitulo">Cajas abiertas ({cajas.length})</h3>
          <Tabla etiqueta="Cajas abiertas">
            <thead>
              <tr>
                <th>Caja</th>
                <th>Usuario</th>
                <th>Sucursal</th>
                <th>Apertura</th>
              </tr>
            </thead>
            <tbody>
              {cajas.map((c) => (
                <tr key={c.cajaSesionId}>
                  <td className="nowrap">N.º {c.cajaSesionId}</td>
                  <td>{c.usuario}</td>
                  <td>{c.sucursal}</td>
                  <td className="nowrap">{fechaHora(c.fechaApertura)}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </>
      )}
      {negativas.length > 0 && (
        <>
          <h3 className="cierre-subtitulo">Existencias negativas ({negativas.length})</h3>
          <Tabla etiqueta="Existencias negativas">
            <thead>
              <tr>
                <th>Código</th>
                <th>Artículo</th>
                <th>Sucursal</th>
                <th className="numero">Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {negativas.map((x) => (
                <tr key={`${x.articuloId}-${x.sucursal}`}>
                  <td className="nowrap">{x.codigo}</td>
                  <td>{x.articulo}</td>
                  <td>{x.sucursal}</td>
                  <td className="numero">{cantidad(x.cantidad)}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </>
      )}
    </section>
  );
}
