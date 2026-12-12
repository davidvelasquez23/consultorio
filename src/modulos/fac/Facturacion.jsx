import { Plus, Printer, Receipt, Search, Trash2, UserRound, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { facturacion as api } from "../../services/fac.js";
import { avisoCajaFacturacion } from "./caja.js";
import {
  agregarItem,
  aMonto,
  calcularTotales,
  dinero,
  documentoParaEnviar,
  erroresDeDocumento,
  ESTADOS_CAI,
  FACTURA,
  faltantes,
  importeDeLinea,
  limpiarCantidad,
  limpiarMonto,
  MAX_LINEAS,
  pagoNuevo,
  porcentajes,
  RECIBO,
  rutaHoja,
  subtotalDeLinea,
  sumaDePagos,
  tiposDisponibles,
} from "./fac.js";

const NOMBRE_IMPUESTO = { EXENTO: "Exento", ISV15: "15 %", ISV18: "18 %" };

const datosVacios = (tipo) => ({ tipo, paciente: null, clienteNombre: "", clienteRtn: "", medicoId: "", atencionId: null, atencion: null });

// FAC-01 Facturación: factura SAR (CAI activo de la sucursal) o recibo interno (permiso RECIBO). Paciente,
// médico y atención opcionales; desde una atención (CLI-02 · Facturar, ?atencion=id) el paciente y el médico
// salen de ella. La vista previa calcula como la base, que vuelve a calcular y validar todo y asigna el
// correlativo. Sin existencia con ADVERTIR la API responde 409: se confirma (permiso SIN_STOCK) y se reenvía.
// La caja (Fase 9B): sin caja abierta en esta sucursal se avisa; con CAJA_OBLIGATORIA = SI no se emite.
export default function Facturacion() {
  const [params, setParams] = useSearchParams();
  const atencionId = Number(params.get("atencion")) || null;
  const [opciones, setOpciones] = useState(null);
  const [error, setError] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null);
  const [datos, setDatos] = useState(null);
  const [lineas, setLineas] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [revisar, setRevisar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState(null); // mensaje del 409 SIN_STOCK
  const [emitido, setEmitido] = useState(null);

  useEffect(() => {
    api
      .opciones()
      .then((o) => {
        setOpciones(o);
        const tipos = tiposDisponibles(o);
        setDatos(datosVacios(tipos[0] ?? FACTURA));
        const efectivo = o.formasPago.find((f) => f.esEfectivo) ?? o.formasPago[0];
        setPagos([pagoNuevo(efectivo ? String(efectivo.formaPagoId) : "")]);
      })
      .catch(setErrorCarga);
  }, []);

  // Desde CLI-02: paciente, RTN y médico de la atención (fijos mientras siga ligada).
  useEffect(() => {
    if (!atencionId || !opciones) return;
    api
      .atencion(atencionId)
      .then((a) =>
        setDatos((d) => ({
          ...d,
          paciente: { pacienteId: a.pacienteId, nombre: a.paciente, rtn: a.pacienteRtn },
          clienteNombre: a.paciente,
          clienteRtn: a.pacienteRtn ?? "",
          medicoId: String(a.medicoId),
          atencionId: a.atencionId,
          atencion: a,
        }))
      )
      .catch(setError);
  }, [atencionId, opciones]);

  const calculaIsv = datos?.tipo === FACTURA || Boolean(opciones?.reciboCalculaIsv);
  const totales = useMemo(
    () => calcularTotales(lineas, { calculaIsv, ...porcentajes(opciones?.impuestos) }),
    [lineas, calculaIsv, opciones]
  );

  if (!opciones || !datos) return errorCarga ? <MensajeError error={errorCarga} /> : <div className="cargando">Cargando…</div>;

  const tipos = tiposDisponibles(opciones);
  const errores = erroresDeDocumento(datos, lineas, pagos, totales);
  const generales = errores.filter((e) => e.indice === null && e.pago === undefined);
  const errorDe = (i) => (revisar ? errores.find((e) => e.indice === i)?.mensaje : null);
  const errorDePago = (i) => (revisar ? errores.find((e) => e.pago === i)?.mensaje : null);
  const sinExistencia = faltantes(lineas);
  const avisoCaja = avisoCajaFacturacion(opciones);
  const bloqueado = Boolean(avisoCaja?.bloquea) || tipos.length === 0;
  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));
  const cambiarLinea = (i, campo, valor) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)));
  const cambiarPago = (i, campo, valor) => setPagos((ps) => ps.map((p, j) => (j === i ? { ...p, [campo]: valor } : p)));
  const pendiente = Math.round((totales.total - sumaDePagos(pagos)) * 100) / 100;

  function quitarAtencion() {
    setParams({}, { replace: true });
    setDatos((d) => ({ ...d, atencionId: null, atencion: null }));
  }

  function nuevo() {
    if (atencionId) setParams({}, { replace: true });
    setDatos(datosVacios(datos.tipo));
    setLineas([]);
    const efectivo = opciones.formasPago.find((f) => f.esEfectivo) ?? opciones.formasPago[0];
    setPagos([pagoNuevo(efectivo ? String(efectivo.formaPagoId) : "")]);
    setRevisar(false);
    setError(null);
    setEmitido(null);
    // El próximo número cambió: se vuelven a pedir las opciones (CAI y serie del recibo).
    api.opciones().then(setOpciones).catch(setError);
  }

  async function enviar(confirmarSinStock = false) {
    setError(null);
    setEnviando(true);
    try {
      const d = await api.emitir(documentoParaEnviar(datos, lineas, pagos, confirmarSinStock));
      setConfirmar(null);
      setEmitido(d);
      window.open(rutaHoja(d.documentoId), "_blank");
    } catch (err) {
      if (err.esConfirmacion && err.confirmacion === "SIN_STOCK" && opciones.puedeSinStock) setConfirmar(err.message);
      else {
        setConfirmar(null);
        setError(err);
      }
    } finally {
      setEnviando(false);
    }
  }

  function emitir(e) {
    e.preventDefault();
    setRevisar(true);
    if (errores.length === 0) enviar(false);
  }

  if (emitido) return <Emitido d={emitido} alNuevo={nuevo} />;

  return (
    <Pagina>
      {avisoCaja && <Alerta tipo={avisoCaja.tipo}>{avisoCaja.texto}</Alerta>}
      <AvisoCai opciones={opciones} />
      {!avisoCaja?.bloquea && tipos.length === 0 && (
        <Alerta tipo="error">
          No puede emitir: la sucursal no tiene un CAI vigente y usted no tiene permiso para emitir recibos internos.
        </Alerta>
      )}

      <form className="formulario fac-formulario" noValidate onSubmit={emitir}>
        <Tarjeta titulo="Documento">
          <div className="fac-rejilla">
            <fieldset className="fac-tipo">
              <legend>Tipo</legend>
              {[FACTURA, RECIBO].map((t) => (
                <label key={t} className="fac-opcion">
                  <input
                    type="radio"
                    name="fac-tipo"
                    value={t}
                    checked={datos.tipo === t}
                    disabled={!tipos.includes(t)}
                    onChange={() => cambiar("tipo", t)}
                  />
                  {t === FACTURA ? "Factura SAR" : "Recibo interno"}
                  <span className="suave">
                    {t === FACTURA ? (opciones.cai ? ` · ${opciones.cai.proximoNumero}` : " · sin CAI") : opciones.proximoRecibo ? ` · ${opciones.proximoRecibo}` : ""}
                  </span>
                </label>
              ))}
            </fieldset>
            <Campo id="fac-medico" etiqueta="Médico (opcional)">
              <select id="fac-medico" value={datos.medicoId} disabled={Boolean(datos.atencionId)} onChange={(e) => cambiar("medicoId", e.target.value)}>
                <option value="">Sin médico</option>
                {opciones.medicos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          {datos.tipo === RECIBO && !opciones.reciboCalculaIsv && (
            <p className="suave fac-nota">El recibo interno no calcula ISV: todo se registra como exento.</p>
          )}

          {datos.atencion && (
            <Alerta tipo="info">
              Atención del {datos.atencion.fecha.slice(8, 10)}/{datos.atencion.fecha.slice(5, 7)}/{datos.atencion.fecha.slice(0, 4)} ·{" "}
              {datos.atencion.paciente} · {datos.atencion.medico}
              <div className="grupo-botones fac-aviso-acciones">
                <Boton tamano="chico" icono={X} onClick={quitarAtencion}>
                  No ligar a la atención
                </Boton>
              </div>
            </Alerta>
          )}

          <Cliente datos={datos} setDatos={setDatos} revisar={revisar} errores={errores} />
        </Tarjeta>

        <Tarjeta titulo="Servicios y artículos" subtitulo={`${lineas.length} de ${MAX_LINEAS} líneas`}>
          <BuscarItems alAgregar={(item, nc) => setLineas((ls) => agregarItem(ls, item, nc))} />
          <Tabla etiqueta="Líneas del documento" hayFilas={lineas.length > 0} vacia="Aún no hay servicios ni artículos.">
            <thead>
              <tr>
                <th>Descripción</th>
                <th>ISV</th>
                <th className="numero">Cantidad</th>
                <th className="numero">Precio</th>
                <th className="numero">Subtotal</th>
                <th className="numero">Descuento</th>
                <th className="numero">Importe</th>
                <th className="centro">No cobrado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lineas.map((l, i) => {
                const mensaje = errorDe(i);
                const sub = subtotalDeLinea(l);
                const imp = importeDeLinea(l);
                return (
                  <tr key={l.clave} className={l.noCobrado ? "fac-no-cobrado" : undefined}>
                    <td>
                      <strong>{l.nombre}</strong>
                      {l.presentacion && <span className="suave"> · {l.presentacion}</span>}
                      {l.controlaInventario && <div className="suave">Existencia {l.existencia ?? 0}</div>}
                      {mensaje && <div className="campo-error">{mensaje}</div>}
                    </td>
                    <td className="nowrap">{calculaIsv ? NOMBRE_IMPUESTO[l.impuestoCodigo] ?? l.impuestoCodigo : "Exento"}</td>
                    <td className="numero">
                      <input
                        className="fac-numero"
                        aria-label={`Cantidad de ${l.nombre}`}
                        aria-invalid={Boolean(mensaje)}
                        inputMode="numeric"
                        value={l.cantidad}
                        onChange={(e) => cambiarLinea(i, "cantidad", limpiarCantidad(e.target.value))}
                      />
                    </td>
                    <td className="numero nowrap">{dinero(l.precio)}</td>
                    <td className="numero nowrap">{sub === null ? "—" : dinero(sub)}</td>
                    <td className="numero">
                      <input
                        className="fac-numero"
                        aria-label={`Descuento de ${l.nombre}`}
                        aria-invalid={Boolean(mensaje)}
                        inputMode="decimal"
                        placeholder="0.00"
                        value={l.descuento}
                        disabled={l.noCobrado}
                        onChange={(e) => cambiarLinea(i, "descuento", limpiarMonto(e.target.value))}
                      />
                    </td>
                    <td className="numero nowrap">{imp === null ? "—" : dinero(imp)}</td>
                    <td className="centro">
                      {l.tipo === "ARTICULO" ? (
                        <input
                          type="checkbox"
                          aria-label={`${l.nombre} no cobrado`}
                          checked={l.noCobrado}
                          onChange={(e) =>
                            setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, noCobrado: e.target.checked, descuento: e.target.checked ? "" : x.descuento } : x)))
                          }
                        />
                      ) : (
                        <span className="suave">—</span>
                      )}
                    </td>
                    <td className="centro">
                      <Boton tamano="chico" variante="fantasma" icono={Trash2} soloIcono onClick={() => setLineas((ls) => ls.filter((_, j) => j !== i))}>
                        {`Quitar ${l.nombre}`}
                      </Boton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Tabla>
          {lineas.some((l) => l.noCobrado) && (
            <p className="suave fac-nota">
              Las líneas no cobradas no suman al total: descuentan inventario y se registran como egreso al costo.
            </p>
          )}
          {sinExistencia.length > 0 && (
            <Alerta tipo={opciones.facturarSinStock === "BLOQUEAR" ? "error" : "aviso"}>
              Sin existencia suficiente en la sucursal:{" "}
              {sinExistencia.map((f) => `${f.nombre} (pide ${f.cantidad}, hay ${f.existencia})`).join(", ")}.{" "}
              {opciones.facturarSinStock === "BLOQUEAR"
                ? "La configuración no permite emitir sin existencia."
                : opciones.puedeSinStock
                  ? "Se le pedirá confirmación al emitir."
                  : "Necesita el permiso para emitir sin existencia."}
            </Alerta>
          )}
        </Tarjeta>

        <div className="fac-pie">
          <Tarjeta titulo="Pagos" className="fac-pagos">
            {pagos.map((p, i) => (
              <div key={p.clave} className="fac-pago">
                <Campo id={`fac-forma-${p.clave}`} etiqueta="Forma de pago" error={errorDePago(i)}>
                  <select id={`fac-forma-${p.clave}`} value={p.formaPagoId} onChange={(e) => cambiarPago(i, "formaPagoId", e.target.value)}>
                    <option value="">Elija…</option>
                    {opciones.formasPago.map((f) => (
                      <option key={f.formaPagoId} value={f.formaPagoId}>
                        {f.nombre}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo id={`fac-monto-${p.clave}`} etiqueta="Monto">
                  <input
                    id={`fac-monto-${p.clave}`}
                    className="fac-numero"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={p.monto}
                    onChange={(e) => cambiarPago(i, "monto", limpiarMonto(e.target.value))}
                  />
                </Campo>
                <div className="grupo-botones fac-pago-acciones">
                  {pendiente > 0 && (
                    <Boton tamano="chico" onClick={() => cambiarPago(i, "monto", String(Math.round(((aMonto(p.monto, null) ?? 0) + pendiente) * 100) / 100))}>
                      Completar
                    </Boton>
                  )}
                  {pagos.length > 1 && (
                    <Boton tamano="chico" variante="fantasma" icono={Trash2} soloIcono onClick={() => setPagos((ps) => ps.filter((_, j) => j !== i))}>
                      Quitar pago
                    </Boton>
                  )}
                </div>
              </div>
            ))}
            {pagos.length < opciones.formasPago.length && (
              <Boton tamano="chico" icono={Plus} onClick={() => setPagos((ps) => [...ps, pagoNuevo()])}>
                Agregar forma de pago
              </Boton>
            )}
            <p className="fac-pendiente">
              Pagado {dinero(sumaDePagos(pagos))}
              {pendiente !== 0 && <span className={pendiente > 0 ? "" : "fac-exceso"}> · {pendiente > 0 ? `faltan ${dinero(pendiente)}` : `sobran ${dinero(-pendiente)}`}</span>}
            </p>
          </Tarjeta>

          <Tarjeta titulo="Totales" className="fac-totales">
            <dl className="fac-totales-lista">
              <dt>Subtotal</dt>
              <dd>{dinero(totales.subtotal)}</dd>
              <dt>Descuento</dt>
              <dd>{dinero(totales.descuento)}</dd>
              <dt>Exento</dt>
              <dd>{dinero(totales.exento)}</dd>
              {calculaIsv && (
                <>
                  <dt>Gravado 15 %</dt>
                  <dd>{dinero(totales.gravado15)}</dd>
                  <dt>Gravado 18 %</dt>
                  <dd>{dinero(totales.gravado18)}</dd>
                  <dt>ISV 15 %</dt>
                  <dd>{dinero(totales.isv15)}</dd>
                  <dt>ISV 18 %</dt>
                  <dd>{dinero(totales.isv18)}</dd>
                </>
              )}
              <dt className="fac-total">Total</dt>
              <dd className="fac-total">{dinero(totales.total)}</dd>
            </dl>
          </Tarjeta>
        </div>

        {revisar && generales.map((e) => <Alerta key={e.mensaje} tipo="error">{e.mensaje}</Alerta>)}
        <MensajeError error={error} />
        <div className="fac-acciones">
          <Boton type="submit" variante="primario" icono={Receipt} disabled={enviando || bloqueado || !tipos.includes(datos.tipo)}>
            {enviando ? "Emitiendo…" : datos.tipo === FACTURA ? "Emitir factura" : "Emitir recibo"}
          </Boton>
        </div>
      </form>

      {confirmar && (
        <Modal titulo="Emitir sin existencia" alCerrar={() => setConfirmar(null)}>
          <Alerta tipo="aviso">{confirmar}</Alerta>
          <p>La existencia quedará en negativo y el documento quedará marcado como emitido sin existencia.</p>
          <div className="modal-pie">
            <Boton onClick={() => setConfirmar(null)}>Cancelar</Boton>
            <Boton variante="primario" disabled={enviando} onClick={() => enviar(true)}>
              {enviando ? "Emitiendo…" : "Emitir de todos modos"}
            </Boton>
          </div>
        </Modal>
      )}
    </Pagina>
  );
}

function AvisoCai({ opciones }) {
  const cai = opciones.cai;
  if (!cai) return <Alerta tipo="aviso">La sucursal no tiene un CAI activo: no se pueden emitir facturas SAR.</Alerta>;
  if (cai.alertas.length === 0) return null;
  const estado = ESTADOS_CAI[cai.estado] ?? { tipo: "aviso" };
  return (
    <Alerta tipo={estado.tipo}>
      {cai.alertas.join(" ")}
      {!cai.permiteFacturar && " No se pueden emitir facturas SAR."}
    </Alerta>
  );
}

// Paciente (opcional) y datos del cliente que van en el documento.
function Cliente({ datos, setDatos, revisar, errores }) {
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [error, setError] = useState(null);
  const errorDe = (campo) => (revisar ? errores.find((e) => e.campo === campo)?.mensaje : null);
  const ligado = Boolean(datos.atencionId);

  function buscar() {
    setError(null);
    api.pacientes(texto).then(setEncontrados).catch(setError);
  }

  function tomar(p) {
    setDatos((d) => ({ ...d, paciente: p, clienteNombre: p.nombre, clienteRtn: p.rtn ?? "" }));
    setEncontrados(null);
    setTexto("");
  }

  return (
    <>
      {datos.paciente ? (
        <div className="fac-paciente">
          <UserRound size={18} aria-hidden="true" />
          <span>
            Paciente: <strong>{datos.paciente.nombre}</strong>
          </span>
          {!ligado && (
            <Boton tamano="chico" variante="fantasma" icono={X} onClick={() => setDatos((d) => ({ ...d, paciente: null }))}>
              Quitar paciente
            </Boton>
          )}
        </div>
      ) : (
        <>
          <div className="fac-buscar">
            <Campo id="fac-paciente" etiqueta="Paciente (opcional)">
              <input
                id="fac-paciente"
                value={texto}
                maxLength={100}
                placeholder="Nombre, identificación o teléfono"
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
          </div>
          <MensajeError error={error} />
          {encontrados && (
            <div className="fac-resultados" role="list">
              {encontrados.items.length === 0 && <p className="suave">No hay pacientes con ese texto.</p>}
              {encontrados.items.map((p) => (
                <button key={p.pacienteId} type="button" role="listitem" className="fac-resultado" onClick={() => tomar(p)}>
                  <strong>{p.nombre}</strong>
                  <span className="suave">{[p.identificacion, p.rtn && `RTN ${p.rtn}`].filter(Boolean).join(" · ")}</span>
                </button>
              ))}
              {encontrados.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
            </div>
          )}
        </>
      )}
      <div className="fac-rejilla">
        <Campo id="fac-cliente" etiqueta="Nombre del cliente" error={errorDe("cliente")}>
          <input
            id="fac-cliente"
            value={datos.clienteNombre}
            maxLength={150}
            onChange={(e) => setDatos((d) => ({ ...d, clienteNombre: e.target.value }))}
          />
        </Campo>
        <Campo id="fac-rtn" etiqueta="RTN del cliente (opcional)" ayuda="14 dígitos, sin guiones" error={errorDe("rtn")}>
          <input
            id="fac-rtn"
            value={datos.clienteRtn}
            inputMode="numeric"
            maxLength={14}
            onChange={(e) => setDatos((d) => ({ ...d, clienteRtn: e.target.value.replace(/\D/g, "") }))}
          />
        </Campo>
      </div>
    </>
  );
}

// Búsqueda de servicios y artículos activos. Un artículo se puede agregar cobrado o como no cobrado.
function BuscarItems({ alAgregar }) {
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [error, setError] = useState(null);

  function buscar() {
    setError(null);
    api.items(texto).then(setEncontrados).catch(setError);
  }

  return (
    <>
      <div className="fac-buscar">
        <Campo id="fac-item" etiqueta="Agregar servicio o artículo">
          <input
            id="fac-item"
            value={texto}
            maxLength={100}
            placeholder="Código o nombre"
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
        {encontrados && (
          <Boton variante="fantasma" icono={X} onClick={() => setEncontrados(null)}>
            Cerrar resultados
          </Boton>
        )}
      </div>
      <MensajeError error={error} />
      {encontrados && (
        <div className="fac-resultados" role="list">
          {encontrados.items.length === 0 && <p className="suave">No hay servicios ni artículos activos con ese texto.</p>}
          {encontrados.items.map((it) => (
            <div key={`${it.tipo}-${it.itemId}`} role="listitem" className="fac-resultado">
              <span>
                <span className="suave">{it.tipo === "SERVICIO" ? "Servicio" : "Artículo"} · </span>
                {it.codigo && <span className="suave">{it.codigo} · </span>}
                <strong>{it.nombre}</strong>
                {it.presentacion && <span className="suave"> · {it.presentacion}</span>}
                <span className="suave nowrap">
                  {" "}
                  · {dinero(it.precio)} · {NOMBRE_IMPUESTO[it.impuestoCodigo] ?? it.impuestoCodigo}
                  {it.controlaInventario && ` · Existencia ${it.existencia ?? 0}`}
                </span>
              </span>
              <span className="grupo-botones">
                <Boton tamano="chico" icono={Plus} onClick={() => alAgregar(it, false)}>
                  Agregar
                </Boton>
                {it.tipo === "ARTICULO" && (
                  <Boton tamano="chico" onClick={() => alAgregar(it, true)}>
                    No cobrado
                  </Boton>
                )}
              </span>
            </div>
          ))}
          {encontrados.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
        </div>
      )}
    </>
  );
}

// Resultado de la emisión: la hoja (original) se abre en otra pestaña; aquí se puede volver a abrir o
// imprimir la copia.
function Emitido({ d, alNuevo }) {
  const nombre = d.tipo === FACTURA ? `Factura ${d.numeroDocumento} emitida.` : `Recibo ${d.numeroDocumento} emitido.`;
  return (
    <Pagina>
      <Alerta tipo="exito">
        {nombre} Cliente: {d.clienteNombre} · Total {dinero(d.total)}
        {d.sinStock && " · Emitido sin existencia."}
        {d.egresoId && " · Los insumos no cobrados quedaron como egreso al costo."}
      </Alerta>
      <div className="grupo-botones">
        <Boton variante="primario" icono={Printer} onClick={() => window.open(rutaHoja(d.documentoId), "_blank")}>
          Imprimir original
        </Boton>
        <Boton icono={Printer} onClick={() => window.open(rutaHoja(d.documentoId, true), "_blank")}>
          Imprimir copia
        </Boton>
        <Boton icono={Plus} onClick={alNuevo}>
          Nuevo documento
        </Boton>
      </div>
    </Pagina>
  );
}
