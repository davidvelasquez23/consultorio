import { Ban, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { documentos as api } from "../../services/fac.js";
import Anular from "../cli/Anular.jsx";
import { avisoDevolucion, mensajeResultadoCaja } from "./caja.js";
import DetalleDocumento, { EtiquetaEstado } from "./DetalleDocumento.jsx";
import { dinero, fechaHora, nombreDocumento, puedeAnularse, TIPOS_DOCUMENTO } from "./fac.js";

const P = "FAC-04";

// FAC-04 Anulación: se busca el documento de la sucursal activa por número, se ve el detalle y, si se puede,
// se anula con motivo. Factura SAR solo en su mes de emisión; recibo sin límite; nunca en un mes cerrado.
// Devuelve los artículos al inventario y anula el egreso de los insumos no cobrados. El efectivo cobrado (Fase 9B):
// si la caja del documento sigue abierta, su esperado baja; si no, se registra una salida de devolución en la caja
// de quien anula; sin caja, se anula sin salida (con CAJA_OBLIGATORIA = SI, no). Antes de anular se muestra qué
// pasará (detalle.devolucion) y, si la base da un impedimento, no se puede anular.
export default function Anulacion() {
  const { puede } = useSesion();
  const [params] = useSearchParams();
  const [numero, setNumero] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [anulando, setAnulando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [error, setError] = useState(null);

  const ver = useCallback(async (id) => {
    setError(null);
    try {
      setDetalle(await api.obtener(id));
    } catch (err) {
      setError(err);
    }
  }, []);

  // Desde FAC-03 llega con ?id=
  const idInicial = Number(params.get("id"));
  useEffect(() => {
    if (idInicial) api.obtener(idInicial).then(setDetalle).catch(setError);
  }, [idInicial]);

  async function buscar(e) {
    e.preventDefault();
    setError(null);
    setDetalle(null);
    setAviso(null);
    try {
      const r = await api.listar({ numero: numero.trim() });
      setEncontrados(r);
      if (r.items.length === 1) await ver(r.items[0].documentoId);
    } catch (err) {
      setError(err);
    }
  }

  async function alAnulado(d) {
    setAnulando(false);
    setAviso(
      `${nombreDocumento(detalle.tipo, detalle.numeroDocumento)} ${detalle.tipo === "FACTURA" ? "anulada" : "anulado"}.` +
        mensajeResultadoCaja(d?.resultadoCaja),
    );
    await ver(detalle.documentoId);
  }

  const devolucion = detalle?.estado === "VIGENTE" && !detalle.impedimentoAnulacion ? avisoDevolucion(detalle.devolucion) : null;
  const anulable = puedeAnularse(detalle) && !devolucion?.bloquea;

  return (
    <Pagina>
      <Tarjeta>
        <form className="filtros" onSubmit={buscar}>
          <Campo id="an-numero" etiqueta="Número del documento">
            <input id="an-numero" value={numero} maxLength={25} onChange={(e) => setNumero(e.target.value)} autoFocus />
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search} disabled={!numero.trim()}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {encontrados && encontrados.items.length !== 1 && (
        <Tarjeta titulo="Documentos encontrados" subtitulo={`${encontrados.totalFilas} con ese número`} sinRelleno>
          {encontrados.truncado && (
            <Alerta tipo="aviso" className="fac-aviso-tope">
              Mostrando {encontrados.items.length} de {encontrados.totalFilas}; escriba más del número.
            </Alerta>
          )}
          <Tabla etiqueta="Documentos encontrados" hayFilas={encontrados.items.length > 0} vacia="No hay documentos con ese número en esta sucursal.">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Número</th>
                <th>Cliente</th>
                <th className="numero">Total</th>
                <th>Estado</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {encontrados.items.map((d) => (
                <tr key={d.documentoId}>
                  <td className="nowrap">{fechaHora(d.fecha)}</td>
                  <td className="nowrap">
                    {TIPOS_DOCUMENTO[d.tipo]} <strong>{d.numeroDocumento}</strong>
                  </td>
                  <td>{d.clienteNombre}</td>
                  <td className="numero nowrap">{dinero(d.total)}</td>
                  <td>
                    <EtiquetaEstado estado={d.estado} />
                  </td>
                  <td className="centro">
                    <Boton tamano="chico" onClick={() => ver(d.documentoId)}>
                      Elegir
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {detalle && (
        <Tarjeta titulo={nombreDocumento(detalle.tipo, detalle.numeroDocumento)}>
          <DetalleDocumento d={detalle} />
          {detalle.estado === "VIGENTE" && detalle.impedimentoAnulacion && (
            <Alerta tipo="aviso">{detalle.impedimentoAnulacion}</Alerta>
          )}
          {devolucion?.bloquea && <Alerta tipo="error">{devolucion.texto}</Alerta>}
          {anulable && (
            <>
              <Alerta tipo="info">
                Al anular, los artículos vuelven al inventario de esta sucursal y se anula el egreso de los insumos no cobrados.
              </Alerta>
              {devolucion && <Alerta tipo={devolucion.tipo}>{devolucion.texto}</Alerta>}
              {puede(P, "ANULAR") && (
                <div className="fac-acciones">
                  <Boton variante="peligro" icono={Ban} onClick={() => setAnulando(true)}>
                    Anular {detalle.tipo === "FACTURA" ? "factura" : "recibo"}
                  </Boton>
                </div>
              )}
            </>
          )}
        </Tarjeta>
      )}

      {anulando && (
        <Anular
          titulo={`Anular ${nombreDocumento(detalle.tipo, detalle.numeroDocumento)}`}
          descripcion={`Total ${dinero(detalle.totales.total)} · ${detalle.clienteNombre}. La anulación no se puede deshacer.`}
          anular={(motivo) => api.anular(detalle.documentoId, motivo)}
          alCerrar={() => setAnulando(false)}
          alAnulado={alAnulado}
        />
      )}
    </Pagina>
  );
}
