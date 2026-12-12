import { CalendarDays, FileCheck2, TrendingUp, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { dashboard } from "../../services/dsh.js";
import {
  cantidad,
  ESTADOS_CAI,
  ESTADOS_CITA,
  ESTADOS_EXISTENCIA,
  horaDe,
  resumenCitas,
  resumenExistencias,
  rutaCai,
  tipoCai,
  valor,
} from "./dsh.js";
import "./Dsh.css";

function Etiqueta({ mapa, codigo }) {
  const e = mapa[codigo] ?? { texto: codigo, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

function Ir({ a, children }) {
  return (
    <Link to={a} className="dsh-ir">
      {children}
    </Link>
  );
}

// Bloques de DSH-01 (en Inicio y en /dsh/DSH-01): de la sucursal de la sesión, cada uno según su permiso.
export default function Bloques() {
  const { puede } = useSesion();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [soloMias, setSoloMias] = useState(true);

  // Al marcar o desmarcar "Solo mis citas" se vuelve a pedir el dashboard
  const cargar = useCallback((mias) => {
    setError(null);
    return dashboard.obtener(mias).then(setDatos).catch(setError);
  }, []);

  useEffect(() => {
    let vigente = true;
    dashboard
      .obtener(true)
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && setError(e));
    return () => {
      vigente = false;
    };
  }, []);

  if (error) return <MensajeError error={error} />;
  if (!datos) return <div className="cargando">Cargando…</div>;

  const { ingresos, citas, existencias, cai } = datos;
  return (
    <div className="dsh-bloques">
      {ingresos && (
        <Tarjeta
          titulo={<><TrendingUp size={18} aria-hidden="true" /> Ingresos</>}
          subtitulo="Sin ISV ni anulados"
          acciones={puede("REP-01", "VER") && <Ir a="/rep/REP-01">Ver reporte</Ir>}
        >
          <dl className="dsh-cifras">
            <div>
              <dt>Hoy</dt>
              <dd>{valor(ingresos.dia.ingresos)}</dd>
              <span className="suave">{cantidad(ingresos.dia.documentos)} documentos</span>
            </div>
            <div>
              <dt>Este mes</dt>
              <dd>{valor(ingresos.mes.ingresos)}</dd>
              <span className="suave">{cantidad(ingresos.mes.documentos)} documentos</span>
            </div>
          </dl>
        </Tarjeta>
      )}

      {cai && (
        <Tarjeta
          titulo={<><FileCheck2 size={18} aria-hidden="true" /> CAI de facturas</>}
          acciones={<Ir a={rutaCai(puede)}>{puede("CFG-02", "VER") ? "Ver CAI" : "Ir a facturación"}</Ir>}
        >
          {cai.tieneCai && (
            <dl className="dsh-datos">
              <dt>Estado</dt>
              <dd>
                <Etiqueta mapa={ESTADOS_CAI} codigo={cai.estado} />
              </dd>
              <dt>Próximo número</dt>
              <dd className="nowrap">{cai.proximoNumero}</dd>
              <dt>Números restantes</dt>
              <dd>{cantidad(cai.numerosRestantes)}</dd>
              <dt>Días para vencer</dt>
              <dd>{cai.diasRestantes < 0 ? "Vencido" : cantidad(cai.diasRestantes)}</dd>
            </dl>
          )}
          {cai.alertas.length > 0 ? (
            <Alerta tipo={tipoCai(cai)}>{cai.alertas.join(" ")}</Alerta>
          ) : (
            <p className="suave">Sin alertas.</p>
          )}
        </Tarjeta>
      )}

      {citas && (
        <Tarjeta
          className="dsh-ancho"
          titulo={<><CalendarDays size={18} aria-hidden="true" /> Citas de hoy</>}
          subtitulo={resumenCitas(citas)}
          acciones={<Ir a="/pac/PAC-02">Ir a la agenda</Ir>}
        >
          {citas.medicoUsuario && (
            <label className="dsh-casilla">
              <input
                type="checkbox"
                checked={soloMias}
                onChange={(e) => {
                  setSoloMias(e.target.checked);
                  cargar(e.target.checked);
                }}
              />
              Solo mis citas
            </label>
          )}
          {citas.items.length === 0 ? (
            <p className="suave">No hay citas para hoy.</p>
          ) : (
            <ul className="dsh-lista">
              {citas.items.map((c) => (
                <li key={c.citaId}>
                  <span className="dsh-hora">{horaDe(c.inicio)}</span>
                  <span className="dsh-lista-texto">
                    <strong>{c.paciente}</strong>
                    <span className="suave"> · {c.medico}</span>
                  </span>
                  <Etiqueta mapa={ESTADOS_CITA} codigo={c.estado} />
                </li>
              ))}
            </ul>
          )}
          {citas.truncado && <p className="suave">Hay más citas; véalas en la agenda.</p>}
        </Tarjeta>
      )}

      {existencias && (
        <Tarjeta
          className="dsh-ancho"
          titulo={<><TriangleAlert size={18} aria-hidden="true" /> Existencias bajo mínimo</>}
          subtitulo={resumenExistencias(existencias)}
          acciones={<Ir a="/inv/INV-05">Ver alertas</Ir>}
        >
          {existencias.items.length === 0 ? (
            <p className="suave">No hay artículos bajo el mínimo.</p>
          ) : (
            <ul className="dsh-lista">
              {existencias.items.map((x) => (
                <li key={x.articuloId}>
                  <span className="dsh-lista-texto">
                    {x.codigo && <span className="suave">{x.codigo} · </span>}
                    <strong>{x.nombre}</strong>
                    {x.presentacion && <span className="suave"> · {x.presentacion}</span>}
                  </span>
                  <span className="suave nowrap">
                    {cantidad(x.existencia)} de {cantidad(x.existenciaMinima)}
                  </span>
                  <Etiqueta mapa={ESTADOS_EXISTENCIA} codigo={x.estado} />
                </li>
              ))}
            </ul>
          )}
          {existencias.truncado && (
            <p className="suave">
              Mostrando {cantidad(existencias.items.length)} de {cantidad(existencias.agotados + existencias.bajoMinimo)}; vea
              todas en Alertas.
            </p>
          )}
        </Tarjeta>
      )}

      {!ingresos && !cai && !citas && !existencias && (
        <Alerta tipo="info">Su rol no tiene permiso para ninguno de los bloques del dashboard.</Alerta>
      )}
    </div>
  );
}
