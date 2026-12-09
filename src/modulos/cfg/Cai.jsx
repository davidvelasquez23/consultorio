import { FilePlus2, Pencil } from "lucide-react";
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
import { corregirCai, crearCai, listarCai, sucursalDelCai } from "../../services/cfg.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { caiValido, ESTADOS_CAI, fechaCorta, numeroSar, porcentajeUso } from "./cfg.js";

const P = "CFG-02";

function EtiquetaEstado({ estado }) {
  const e = ESTADOS_CAI[estado] ?? { texto: estado, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// CFG-02 Parámetros SAR: CAI activo con su uso y alertas, historial, registrar y corregir.
export default function Cai() {
  const { puede } = useSesion();
  const [listado, setListado] = useState(null);
  const [hoy, setHoy] = useState(null);
  // Sucursal de la sesión: el CAI lleva su establecimiento (CFG-06).
  const [sucursal, setSucursal] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [formulario, setFormulario] = useState(null); // { cai? } — sin cai: registrar

  const cargar = useCallback(
    () =>
      listarCai()
        .then((l) => {
          setListado(l);
          setError(null);
        })
        .catch(setError),
    []
  );

  useEffect(() => {
    cargar();
    obtenerFechaSistema()
      .then((f) => setHoy(f.hoy))
      .catch(() => {});
    sucursalDelCai()
      .then(setSucursal)
      .catch(setError);
  }, [cargar]);

  const activo = listado?.items.find((c) => c.activo) ?? null;

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={FilePlus2} onClick={() => setFormulario({})} disabled={!hoy || !sucursal}>
            Registrar CAI nuevo
          </Boton>
        )
      }
    >
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!formulario && <MensajeError error={error} />}

      {listado && !activo && (
        <Alerta tipo="aviso">No hay un CAI activo: solo se podrán emitir recibos internos.</Alerta>
      )}

      {activo && (
        <Tarjeta
          titulo="CAI activo"
          acciones={
            puede(P, "EDITAR") &&
            activo.sePuedeCorregir && (
              <Boton icono={Pencil} onClick={() => setFormulario({ cai: activo })} disabled={!hoy || !sucursal}>
                Corregir
              </Boton>
            )
          }
        >
          <div className="cai-activo">
            <div className="cai-codigo">
              <span className="campo-ayuda">CAI</span>
              <strong>{activo.cai}</strong>
              <EtiquetaEstado estado={activo.estado} />
            </div>
            <dl className="cai-datos">
              <div>
                <dt>Rango autorizado</dt>
                <dd>
                  {activo.numeroDesde} a {activo.numeroHasta}
                </dd>
              </div>
              <div>
                <dt>Próximo número</dt>
                <dd>
                  {activo.numerosRestantes > 0
                    ? numeroSar(activo.establecimiento, activo.puntoEmision, activo.tipo, activo.numeroSiguiente)
                    : "Rango agotado"}
                </dd>
              </div>
              <div>
                <dt>Números restantes</dt>
                <dd>{activo.numerosRestantes.toLocaleString("es-HN")}</dd>
              </div>
              <div>
                <dt>Fecha límite de emisión</dt>
                <dd>
                  {fechaCorta(activo.fechaLimite)}{" "}
                  <span className="suave">
                    ({activo.diasRestantes < 0 ? "vencido" : activo.diasRestantes === 0 ? "hoy" : `${activo.diasRestantes} días`})
                  </span>
                </dd>
              </div>
            </dl>
            <div className="cai-uso">
              <div className="cai-uso-texto">
                <span>Uso del rango</span>
                <span>{porcentajeUso(activo)} %</span>
              </div>
              <div
                className={`cai-barra cai-barra-${ESTADOS_CAI[activo.estado]?.tipo ?? "exito"}`}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={porcentajeUso(activo)}
                aria-label="Uso del rango del CAI"
              >
                <span style={{ width: `${porcentajeUso(activo)}%` }} />
              </div>
            </div>
            {activo.alertas.map((a) => (
              <Alerta key={a} tipo={ESTADOS_CAI[activo.estado]?.tipo === "error" ? "error" : "aviso"}>
                {a}
              </Alerta>
            ))}
            {!activo.sePuedeCorregir && (
              <p className="campo-ayuda">Este CAI ya tiene facturas emitidas: para cambiar datos, registre un CAI nuevo.</p>
            )}
          </div>
        </Tarjeta>
      )}

      {listado && (
        <Tarjeta titulo="Historial de CAI" subtitulo="Los CAI anteriores se conservan para reimprimir." sinRelleno>
          {listado.truncado && (
            <Alerta tipo="aviso" className="cfg-aviso-tope">
              Mostrando los {listado.items.length} CAI más recientes de {listado.totalFilas}.
            </Alerta>
          )}
          <Tabla etiqueta="Historial de CAI" hayFilas={listado.items.length > 0} vacia="Aún no se ha registrado ningún CAI.">
            <thead>
              <tr>
                <th>CAI</th>
                <th>Rango</th>
                <th>Fecha límite</th>
                <th className="centro">Facturas</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((c) => (
                <tr key={c.caiId}>
                  <td className="nowrap cai-monoespacio">{c.cai}</td>
                  <td className="nowrap">
                    {c.numeroDesde} a {c.numeroHasta}
                  </td>
                  <td className="nowrap">{fechaCorta(c.fechaLimite)}</td>
                  <td className="centro">{c.facturasEmitidas}</td>
                  <td>
                    <EtiquetaEstado estado={c.estado} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {formulario && (
        <FormularioCai
          cai={formulario.cai}
          establecimiento={sucursal.establecimiento}
          hoy={hoy}
          hayActivo={!!activo}
          alCerrar={() => setFormulario(null)}
          alGuardar={async (datos) => {
            if (formulario.cai) await corregirCai(formulario.cai.caiId, datos);
            else await crearCai(datos);
            setFormulario(null);
            setAviso(formulario.cai ? "CAI corregido." : "CAI registrado. Es el CAI activo desde ahora.");
            await cargar();
          }}
        />
      )}
    </Pagina>
  );
}

// El establecimiento no se escribe: es el de la sucursal de la sesión (se cambia en CFG-06 mientras no tenga CAI).
function FormularioCai({ cai, establecimiento, hoy, hayActivo, alCerrar, alGuardar }) {
  const corregir = !!cai;
  const [datos, setDatos] = useState(() => ({
    cai: cai?.cai ?? "",
    establecimiento,
    puntoEmision: cai?.puntoEmision ?? "001",
    tipo: cai?.tipo ?? "01",
    rangoInicial: cai ? String(cai.rangoInicial) : "",
    rangoFinal: cai ? String(cai.rangoFinal) : "",
    numeroSiguiente: cai ? String(cai.numeroSiguiente) : "",
    fechaLimite: cai?.fechaLimite ?? "",
  }));
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo, soloDigitos = false) => (e) =>
    setDatos({ ...datos, [campo]: soloDigitos ? e.target.value.replace(/\D/g, "") : e.target.value });

  const inicial = Number(datos.rangoInicial);
  const final = Number(datos.rangoFinal);
  const formatoOk = /^\d{3}$/.test(datos.establecimiento) && /^\d{3}$/.test(datos.puntoEmision) && /^\d{2}$/.test(datos.tipo);
  const rangoOk = inicial >= 1 && final >= inicial && final <= 99999999;

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await alGuardar({
        cai: datos.cai.trim().toUpperCase(),
        establecimiento: datos.establecimiento,
        puntoEmision: datos.puntoEmision,
        tipo: datos.tipo,
        rangoInicial: inicial,
        rangoFinal: final,
        numeroSiguiente: corregir ? Number(datos.numeroSiguiente) : null,
        fechaLimite: datos.fechaLimite || null,
      });
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={corregir ? "Corregir CAI activo" : "Registrar CAI nuevo"} alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" onSubmit={enviar} noValidate>
        {!corregir && hayActivo && (
          <Alerta tipo="aviso">El CAI activo quedará inactivo y se conservará para reimprimir sus facturas.</Alerta>
        )}
        <Campo
          id="cai-cai"
          etiqueta="CAI"
          ayuda="Formato XXXXXX-XXXXXX-XXXXXX-XXXXXX-XXXXXX-XX (hexadecimal)."
          error={datos.cai && !caiValido(datos.cai) ? "El CAI no tiene el formato de la SAR." : null}
        >
          <input
            id="cai-cai"
            className="cai-monoespacio"
            value={datos.cai}
            onChange={(e) => setDatos({ ...datos, cai: e.target.value.toUpperCase() })}
            maxLength={37}
            spellCheck={false}
            autoFocus
          />
        </Campo>
        <div className="cfg-rejilla cfg-rejilla-3">
          <Campo id="cai-establecimiento" etiqueta="Establecimiento" ayuda="El de la sucursal (CFG-06).">
            <input id="cai-establecimiento" value={datos.establecimiento} readOnly />
          </Campo>
          <Campo id="cai-punto" etiqueta="Punto de emisión" ayuda="3 dígitos">
            <input id="cai-punto" inputMode="numeric" value={datos.puntoEmision} onChange={cambiar("puntoEmision", true)} maxLength={3} />
          </Campo>
          <Campo id="cai-tipo" etiqueta="Tipo de documento" ayuda="2 dígitos (01: factura)">
            <input id="cai-tipo" inputMode="numeric" value={datos.tipo} onChange={cambiar("tipo", true)} maxLength={2} />
          </Campo>
          <Campo id="cai-inicial" etiqueta="Rango inicial">
            <input id="cai-inicial" inputMode="numeric" value={datos.rangoInicial} onChange={cambiar("rangoInicial", true)} maxLength={8} />
          </Campo>
          <Campo id="cai-final" etiqueta="Rango final">
            <input id="cai-final" inputMode="numeric" value={datos.rangoFinal} onChange={cambiar("rangoFinal", true)} maxLength={8} />
          </Campo>
          <Campo id="cai-fecha" etiqueta="Fecha límite de emisión" ayuda="Hoy o después.">
            <input id="cai-fecha" type="date" min={hoy ?? undefined} value={datos.fechaLimite} onChange={cambiar("fechaLimite")} />
          </Campo>
          {corregir && (
            <Campo id="cai-siguiente" etiqueta="Número siguiente" ayuda="Dentro del rango.">
              <input id="cai-siguiente" inputMode="numeric" value={datos.numeroSiguiente} onChange={cambiar("numeroSiguiente", true)} maxLength={8} />
            </Campo>
          )}
        </div>
        {formatoOk && rangoOk && (
          <Alerta tipo="info">
            Numeración: {numeroSar(datos.establecimiento, datos.puntoEmision, datos.tipo, inicial)} a{" "}
            {numeroSar(datos.establecimiento, datos.puntoEmision, datos.tipo, final)}
            {!corregir && <> · el primer número será el inicial del rango.</>}
          </Alerta>
        )}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !caiValido(datos.cai) || !formatoOk || !rangoOk || !datos.fechaLimite}>
            {enviando ? "Guardando…" : corregir ? "Guardar corrección" : "Registrar CAI"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
