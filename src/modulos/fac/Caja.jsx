import { Eye, Lock, LockOpen, Minus, Printer, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { caja as api } from "../../services/fac.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import Anular from "../cli/Anular.jsx";
import { mesCerrado } from "../cfg/cierre.js";
import {
  cierreParaEnviar,
  contadoInicial,
  diferenciasDeCierre,
  errorDeApertura,
  erroresDeCierre,
  erroresDeSalida,
  ESTADOS_CAJA,
  ESTADOS_SALIDA,
  filtrosCaja,
  hayDiferencia,
  MAX_CONCEPTO,
  MAX_NUMERO,
  rutaCuadre,
  salidaParaEnviar,
  salidaVacia,
  sinErroresDeCierre,
  TIPOS_SALIDA,
} from "./caja.js";
import { EtiquetaEstado } from "./DetalleDocumento.jsx";
import { dinero, fechaHora, limpiarMonto, rangoInvalido, TIPOS_DOCUMENTO } from "./fac.js";

const P = "FAC-05";
const vacio = <span className="suave">—</span>;

function Etiqueta({ mapa, codigo }) {
  const e = mapa[codigo] ?? { texto: codigo, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// FAC-05 Caja: una caja abierta por usuario en total, en la sucursal donde la abrió. El dueño abre su caja,
// registra salidas (con gasto opcional en EGR-01) y la cierra con lo contado; el administrador ve y cierra las
// cajas de la sucursal y anula salidas, pero no registra salidas en una caja ajena. El historial muestra las
// cajas propias (el administrador, todas las de la sucursal). Impresión: cuadre (cerrada) o corte parcial.
export default function Caja() {
  const { puede } = useSesion();
  const [actual, setActual] = useState(undefined);
  const [opciones, setOpciones] = useState(null);
  const [vista, setVista] = useState(null);
  const [filtros, setFiltros] = useState(null);
  const [ultimoMesCerrado, setUltimoMesCerrado] = useState(null); // "yyyy-MM" o null
  const [historial, setHistorial] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [error, setError] = useState(null);

  const buscar = useCallback((f) => api.listar(f).then(setHistorial).catch(setError), []);

  useEffect(() => {
    Promise.all([
      // La caja actual del usuario: si está en esta sucursal, su detalle queda a la vista.
      api.actual().then(async (a) => {
        setVista(a?.enEstaSucursal ? await api.obtener(a.cajaSesionId) : null);
        setActual(a);
      }),
      api.opciones().then(setOpciones),
      obtenerFechaSistema().then((s) => {
        setUltimoMesCerrado(s.ultimoMesCerrado ?? null);
        const f = filtrosCaja(s.hoy);
        setFiltros(f);
        return buscar(f);
      }),
    ]).catch(setError);
  }, [buscar]);

  // Tras una operación: la caja vuelve actualizada y se refrescan la actual y el historial.
  async function actualizada(c, mensaje) {
    setVista(c);
    setAviso(mensaje);
    setError(null);
    try {
      setActual(await api.actual());
      if (filtros) await buscar(filtros);
    } catch (err) {
      setError(err);
    }
  }

  async function ver(id) {
    setError(null);
    setAviso(null);
    try {
      setVista(await api.obtener(id));
    } catch (err) {
      setError(err);
    }
  }

  if (actual === undefined && !error) return <div className="cargando">Cargando…</div>;

  const otraSucursal = actual && !actual.enEstaSucursal;

  return (
    <Pagina>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {otraSucursal && (
        <Alerta tipo="aviso">
          Su caja (N.º {actual.cajaSesionId}) está abierta en la sucursal {actual.sucursal} desde {fechaHora(actual.fechaApertura)}.
          Para operarla o cerrarla, cámbiese a esa sucursal.
        </Alerta>
      )}
      {actual === null && puede(P, "CREAR") && <AbrirCaja alAbierta={(c) => actualizada(c, "Caja abierta.")} />}
      {actual === null && !puede(P, "CREAR") && <Alerta tipo="info">No tiene una caja abierta.</Alerta>}

      {vista && (
        <DetalleCaja
          c={vista}
          opciones={opciones}
          ultimoMesCerrado={ultimoMesCerrado}
          esActual={vista.cajaSesionId === actual?.cajaSesionId}
          alCambio={actualizada}
          alOcultar={vista.cajaSesionId === actual?.cajaSesionId ? null : () => setVista(null)}
        />
      )}

      {filtros && <Historial filtros={filtros} setFiltros={setFiltros} historial={historial} buscar={buscar} alVer={ver} />}
    </Pagina>
  );
}

function AbrirCaja({ alAbierta }) {
  const [fondo, setFondo] = useState("");
  const [revisar, setRevisar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const errorFondo = errorDeApertura(fondo);

  async function enviar(e) {
    e.preventDefault();
    setRevisar(true);
    if (errorFondo) return;
    setError(null);
    setEnviando(true);
    try {
      alAbierta(await api.abrir(Number(fondo)));
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta titulo="Abrir caja" subtitulo="No tiene una caja abierta. Indique el fondo con que empieza (puede ser 0).">
      <MensajeError error={error} />
      <form className="filtros" noValidate onSubmit={enviar}>
        <Campo id="cj-fondo" etiqueta="Fondo de apertura (L)" error={revisar ? errorFondo : null}>
          <input id="cj-fondo" inputMode="decimal" value={fondo} onChange={(e) => setFondo(limpiarMonto(e.target.value))} autoFocus />
        </Campo>
        <div className="filtros-acciones">
          <Boton type="submit" variante="primario" icono={LockOpen} disabled={enviando}>
            Abrir caja
          </Boton>
        </div>
      </form>
    </Tarjeta>
  );
}

function DetalleCaja({ c, opciones, ultimoMesCerrado, esActual, alCambio, alOcultar }) {
  const { puede } = useSesion();
  const [modal, setModal] = useState(null);
  const abierta = c.estado === "ABIERTA";
  const ef = c.efectivo;
  const salidas = c.puedeRegistrarSalidas && puede(P, "CREAR");
  const cerrar = c.puedeCerrar && puede(P, "EDITAR");
  const anularSalidas = c.puedeAnularSalidas && puede(P, "ANULAR");

  const listo = (mensaje) => (nueva) => {
    setModal(null);
    alCambio(nueva, mensaje);
  };

  return (
    <Tarjeta
      titulo={`${esActual ? "Su caja" : "Caja"} N.º ${c.cajaSesionId}`}
      subtitulo={`${c.usuarioNombre} · ${c.sucursal}`}
      acciones={
        <>
          {salidas && (
            <Boton icono={Minus} onClick={() => setModal({ tipo: "salida" })}>
              Registrar salida
            </Boton>
          )}
          {puede(P, "IMPRIMIR") && (
            <Boton icono={Printer} onClick={() => window.open(rutaCuadre(c.cajaSesionId), "_blank")}>
              {abierta ? "Corte parcial" : "Imprimir cuadre"}
            </Boton>
          )}
          {cerrar && (
            <Boton variante="primario" icono={Lock} onClick={() => setModal({ tipo: "cerrar" })}>
              Cerrar caja
            </Boton>
          )}
          {alOcultar && <Boton onClick={alOcultar}>Ocultar</Boton>}
        </>
      }
    >
      <dl className="fac-datos">
        <dt>Estado</dt>
        <dd>
          <Etiqueta mapa={ESTADOS_CAJA} codigo={c.estado} />
        </dd>
        <dt>Apertura</dt>
        <dd>
          {fechaHora(c.fechaApertura)} · fondo {dinero(c.montoApertura)}
        </dd>
        {!abierta && (
          <>
            <dt>Cierre</dt>
            <dd>
              {fechaHora(c.fechaCierre)}
              {c.usuarioCierre && ` · ${c.usuarioCierre}`}
            </dd>
            <dt>Observación</dt>
            <dd>{c.observacionCierre ?? vacio}</dd>
          </>
        )}
      </dl>

      <div className="caja-resumen" aria-label="Efectivo">
        <Cifra etiqueta="Fondo" valor={ef.apertura} />
        <Cifra etiqueta="Cobrado en efectivo" valor={ef.cobrado} signo="+" />
        <Cifra etiqueta="Salidas" valor={ef.salidas} signo="−" />
        <Cifra etiqueta={abierta ? "Efectivo esperado" : "Efectivo esperado al cerrar"} valor={ef.esperado} destacada />
      </div>

      {(c.sinCaja ?? []).length > 0 && (
        <Alerta tipo="aviso">
          Mientras esta caja estuvo abierta, {c.usuarioNombre} emitió {c.sinCaja.length}{" "}
          {c.sinCaja.length === 1 ? "documento" : "documentos"} sin caja en otra sucursal:{" "}
          {c.sinCaja.map((d) => `${TIPOS_DOCUMENTO[d.tipo]} ${d.numeroDocumento} (${d.sucursal}, ${dinero(d.total)})`).join("; ")}.
          Su efectivo no está en esta caja.
        </Alerta>
      )}

      <h3 className="caja-subtitulo">Formas de pago</h3>
      <Tabla etiqueta="Formas de pago" hayFilas={c.formas.length > 0} vacia="Sin movimientos.">
        <thead>
          <tr>
            <th>Forma</th>
            <th className="numero">Esperado</th>
            {!abierta && <th className="numero">Contado</th>}
            {!abierta && <th className="numero">Diferencia</th>}
          </tr>
        </thead>
        <tbody>
          {c.formas.map((f) => (
            <tr key={f.formaPagoId}>
              <td>{f.formaPago}</td>
              <td className="numero nowrap">{dinero(f.esperado)}</td>
              {!abierta && <td className="numero nowrap">{dinero(f.contado)}</td>}
              {!abierta && <td className={`numero nowrap ${Number(f.diferencia) !== 0 ? "caja-diferencia" : ""}`}>{dinero(f.diferencia)}</td>}
            </tr>
          ))}
        </tbody>
      </Tabla>

      <h3 className="caja-subtitulo">Documentos</h3>
      <Tabla etiqueta="Documentos de la caja" hayFilas={c.documentos.length > 0} vacia="La caja no tiene documentos.">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Número</th>
            <th>Cliente</th>
            <th className="numero">Total</th>
            <th className="numero">Efectivo</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {c.documentos.map((d) => (
            <tr key={d.documentoId}>
              <td className="nowrap">{fechaHora(d.fecha)}</td>
              <td className="nowrap">
                {TIPOS_DOCUMENTO[d.tipo]} <strong>{d.numeroDocumento}</strong>
              </td>
              <td>{d.clienteNombre}</td>
              <td className="numero nowrap">{dinero(d.total)}</td>
              <td className="numero nowrap">{dinero(d.efectivo)}</td>
              <td>
                <EtiquetaEstado estado={d.estado} />
              </td>
            </tr>
          ))}
        </tbody>
      </Tabla>

      <h3 className="caja-subtitulo">Salidas</h3>
      <Tabla etiqueta="Salidas de la caja" hayFilas={c.salidas.length > 0} vacia="La caja no tiene salidas.">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Tipo</th>
            <th>Concepto</th>
            <th>Gasto</th>
            <th className="numero">Monto</th>
            <th>Estado</th>
            {anularSalidas && abierta && <th className="centro">Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {c.salidas.map((s) => (
            <tr key={s.cajaSalidaId}>
              <td className="nowrap">{fechaHora(s.fecha)}</td>
              <td>{TIPOS_SALIDA[s.tipo] ?? s.tipo}</td>
              <td>
                {s.concepto}
                {s.documento && <div className="suave">{s.documento}</div>}
                {s.motivoAnulacion && <div className="suave">Anulada: {s.motivoAnulacion}</div>}
              </td>
              <td>{s.egresoId ? `${s.categoria} · egreso ${s.egresoId}` : vacio}</td>
              <td className="numero nowrap">{dinero(s.monto)}</td>
              <td>
                <Etiqueta mapa={ESTADOS_SALIDA} codigo={s.estado} />
              </td>
              {anularSalidas && abierta && (
                <td className="centro">
                  {s.tipo === "SALIDA" &&
                    s.estado === "VIGENTE" &&
                    (mesCerrado(s.fecha, ultimoMesCerrado) ? (
                      <span className="suave nowrap" title="La salida es de un mes cerrado: no se puede anular.">
                        Mes cerrado
                      </span>
                    ) : (
                      <Boton tamano="chico" variante="peligro" onClick={() => setModal({ tipo: "anular", salida: s })}>
                        Anular
                      </Boton>
                    ))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </Tabla>

      {modal?.tipo === "salida" && (
        <FormularioSalida c={c} opciones={opciones} alCerrar={() => setModal(null)} alGuardado={listo("Salida registrada.")} />
      )}
      {modal?.tipo === "cerrar" && <CerrarCaja c={c} alCerrar={() => setModal(null)} alCerrada={listo("Caja cerrada.")} />}
      {modal?.tipo === "anular" && (
        <AnularSalida s={modal.salida} alCerrar={() => setModal(null)} alAnulada={listo("Salida anulada.")} />
      )}
    </Tarjeta>
  );
}

function Cifra({ etiqueta, valor, signo, destacada = false }) {
  return (
    <div className={destacada ? "caja-cifra caja-cifra-destacada" : "caja-cifra"}>
      <span className="caja-cifra-etiqueta">{etiqueta}</span>
      <strong>
        {signo && <span className="suave">{signo} </span>}
        {dinero(valor)}
      </strong>
    </div>
  );
}

function FormularioSalida({ c, opciones, alCerrar, alGuardado }) {
  const [d, setD] = useState(salidaVacia);
  const [revisar, setRevisar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const errores = erroresDeSalida(d, c.efectivo.esperado);
  const err = (campo) => (revisar ? errores[campo] : null);
  const cambiar = (campo) => (e) => setD({ ...d, [campo]: campo === "monto" ? limpiarMonto(e.target.value) : e.target.value });
  const conGasto = Boolean(d.categoriaGastoId);

  async function enviar(e) {
    e.preventDefault();
    setRevisar(true);
    if (Object.keys(errores).length) return;
    setError(null);
    setEnviando(true);
    try {
      alGuardado(await api.registrarSalida(salidaParaEnviar(d)));
    } catch (er) {
      setError(er);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Registrar salida de efectivo" alCerrar={alCerrar}>
      <form className="formulario" noValidate onSubmit={enviar}>
        <p>Efectivo esperado: {dinero(c.efectivo.esperado)}. La salida no puede ser mayor.</p>
        <MensajeError error={error} />
        <Campo id="cs-monto" etiqueta="Monto (L)" error={err("monto")}>
          <input id="cs-monto" inputMode="decimal" value={d.monto} onChange={cambiar("monto")} autoFocus />
        </Campo>
        <Campo id="cs-concepto" etiqueta="Concepto" error={err("concepto")}>
          <textarea id="cs-concepto" rows={2} maxLength={MAX_CONCEPTO} value={d.concepto} onChange={cambiar("concepto")} />
        </Campo>
        <Campo
          id="cs-categoria"
          etiqueta="Categoría del gasto (opcional)"
          ayuda="Con categoría, la salida también registra el gasto en Egresos (EGR-01); el comprobante se adjunta allá."
          error={err("categoriaGastoId")}
        >
          <select id="cs-categoria" value={d.categoriaGastoId} onChange={cambiar("categoriaGastoId")}>
            <option value="">Sin gasto</option>
            {(opciones?.categorias ?? []).map((x) => (
              <option key={x.categoriaGastoId} value={x.categoriaGastoId}>
                {x.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="cs-proveedor" etiqueta="Proveedor (opcional)">
          <select id="cs-proveedor" value={d.proveedorId} onChange={cambiar("proveedorId")} disabled={!conGasto}>
            <option value="">Sin proveedor</option>
            {(opciones?.proveedores ?? []).map((x) => (
              <option key={x.proveedorId} value={x.proveedorId}>
                {x.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="cs-numero" etiqueta="Número de documento (opcional)" error={err("numeroDocumento")}>
          <input id="cs-numero" maxLength={MAX_NUMERO} value={d.numeroDocumento} onChange={cambiar("numeroDocumento")} disabled={!conGasto} />
        </Campo>
        <footer className="modal-pie">
          <Boton onClick={alCerrar}>Volver</Boton>
          <Boton type="submit" variante="primario" icono={Minus} disabled={enviando}>
            Registrar salida
          </Boton>
        </footer>
      </form>
    </Modal>
  );
}

function CerrarCaja({ c, alCerrar, alCerrada }) {
  const [contado, setContado] = useState(() => contadoInicial(c.formas));
  const [observacion, setObservacion] = useState("");
  const [revisar, setRevisar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const filas = diferenciasDeCierre(c.formas, contado);
  const errores = erroresDeCierre(c.formas, contado, observacion);

  async function enviar(e) {
    e.preventDefault();
    setRevisar(true);
    if (!sinErroresDeCierre(errores)) return;
    setError(null);
    setEnviando(true);
    try {
      alCerrada(await api.cerrar(c.cajaSesionId, cierreParaEnviar(c.formas, contado, observacion)));
    } catch (er) {
      setError(er);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Cerrar caja N.º ${c.cajaSesionId}`} alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={enviar}>
        <p>Escriba lo contado de cada forma de pago. Al cerrar, la caja ya no admite documentos ni salidas.</p>
        <MensajeError error={error} />
        <Tabla etiqueta="Lo contado" hayFilas={filas.length > 0}>
          <thead>
            <tr>
              <th>Forma</th>
              <th className="numero">Esperado</th>
              <th>Contado (L)</th>
              <th className="numero">Diferencia</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.formaPagoId}>
                <td>{f.formaPago}</td>
                <td className="numero nowrap">{dinero(f.esperado)}</td>
                <td>
                  <input
                    aria-label={`Contado de ${f.formaPago}`}
                    inputMode="decimal"
                    className="caja-contado"
                    value={contado[f.formaPagoId]}
                    onChange={(e) => setContado({ ...contado, [f.formaPagoId]: limpiarMonto(e.target.value) })}
                  />
                  {revisar && errores.formas[f.formaPagoId] && <div className="campo-error">{errores.formas[f.formaPagoId]}</div>}
                </td>
                <td className={`numero nowrap ${f.diferencia ? "caja-diferencia" : ""}`}>
                  {f.diferencia === null ? vacio : dinero(f.diferencia)}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <Campo
          id="cc-observacion"
          etiqueta={hayDiferencia(filas) ? "Observación (obligatoria: hay diferencias)" : "Observación (opcional)"}
          error={revisar ? errores.observacion : null}
        >
          <textarea id="cc-observacion" rows={3} maxLength={MAX_CONCEPTO} value={observacion} onChange={(e) => setObservacion(e.target.value)} />
        </Campo>
        <footer className="modal-pie">
          <Boton onClick={alCerrar}>Volver</Boton>
          <Boton type="submit" variante="primario" icono={Lock} disabled={enviando}>
            Cerrar caja
          </Boton>
        </footer>
      </form>
    </Modal>
  );
}

function AnularSalida({ s, alCerrar, alAnulada }) {
  return (
    <Anular
      titulo="Anular salida"
      descripcion={`${dinero(s.monto)} · ${s.concepto}.${s.egresoId ? " También se anula su gasto en Egresos." : ""} El efectivo vuelve al esperado de la caja.`}
      anular={(motivo) => api.anularSalida(s.cajaSalidaId, motivo)}
      alCerrar={alCerrar}
      alAnulado={alAnulada}
    />
  );
}

function Historial({ filtros, setFiltros, historial, buscar, alVer }) {
  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });
  const invalido = rangoInvalido(filtros);
  return (
    <>
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <Campo id="ch-desde" etiqueta="Abiertas desde">
            <input id="ch-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </Campo>
          <Campo id="ch-hasta" etiqueta="Hasta" error={invalido ? "No puede ser anterior a Desde." : null}>
            <input id="ch-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </Campo>
          <Campo id="ch-estado" etiqueta="Estado">
            <select id="ch-estado" value={filtros.estado} onChange={cambiar("estado")}>
              <option value="">Todas</option>
              {Object.entries(ESTADOS_CAJA).map(([codigo, e]) => (
                <option key={codigo} value={codigo}>
                  {e.texto}
                </option>
              ))}
            </select>
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search} disabled={invalido}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>
      {historial && (
        <Tarjeta titulo="Historial de cajas" subtitulo={`${historial.totalFilas} ${historial.totalFilas === 1 ? "caja" : "cajas"}`} sinRelleno>
          {historial.truncado && (
            <Alerta tipo="aviso" className="fac-aviso-tope">
              Mostrando {historial.items.length} de {historial.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla etiqueta="Historial de cajas" hayFilas={historial.items.length > 0} vacia="No hay cajas con esos filtros.">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Usuario</th>
                <th>Apertura</th>
                <th>Cierre</th>
                <th className="numero">Fondo</th>
                <th className="numero">Efectivo esperado</th>
                <th className="numero">Diferencia</th>
                <th>Estado</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {historial.items.map((x) => (
                <tr key={x.cajaSesionId}>
                  <td>{x.cajaSesionId}</td>
                  <td>{x.usuario}</td>
                  <td className="nowrap">{fechaHora(x.fechaApertura)}</td>
                  <td className="nowrap">{x.fechaCierre ? fechaHora(x.fechaCierre) : vacio}</td>
                  <td className="numero nowrap">{dinero(x.montoApertura)}</td>
                  <td className="numero nowrap">{dinero(x.efectivoEsperado)}</td>
                  <td className={`numero nowrap ${Number(x.diferencia ?? 0) !== 0 ? "caja-diferencia" : ""}`}>
                    {x.diferencia === null ? vacio : dinero(x.diferencia)}
                  </td>
                  <td>
                    <Etiqueta mapa={ESTADOS_CAJA} codigo={x.estado} />
                  </td>
                  <td className="centro">
                    <Boton tamano="chico" variante="fantasma" icono={Eye} soloIcono onClick={() => alVer(x.cajaSesionId)}>
                      {`Ver caja ${x.cajaSesionId}`}
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
    </>
  );
}
