import { ArrowDown, ArrowUp, Equal, Receipt, Scale, TrendingUp, Users } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router";
import MensajeError from "../../componentes/MensajeError.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { dashboard } from "../../services/dsh.js";
import { FiltroSucursal } from "../rep/Comunes.jsx";
import { parametrosDeSucursal } from "../rep/rep.js";
import { cantidad, comparar, notaDeHoy, PERIODOS_INDICADOR, rango, valor } from "./dsh.js";
import { useConsulta } from "./useConsulta.js";
import "./Dsh.css";

// Recharts va en su propio chunk: Inicio muestra los indicadores sin esperarlo.
const Graficas = lazy(() => import("./Graficas.jsx"));

const INDICADORES = [
  { clave: "pacientes", titulo: "Pacientes atendidos", icono: Users, formato: cantidad, subtitulo: "Personas distintas" },
  {
    clave: "ingresos",
    titulo: "Ingresos",
    icono: TrendingUp,
    formato: valor,
    subtitulo: "Sin ISV ni anulados",
    reporte: "REP-01",
    detalle: (p) => `${cantidad(p.documentos)} ${p.documentos === 1 ? "documento" : "documentos"}`,
  },
  {
    clave: "gastos",
    titulo: "Gastos",
    icono: Receipt,
    formato: valor,
    subtitulo: "Gastos manuales y compras",
    subirEsBueno: false,
  },
  { clave: "utilidad", titulo: "Utilidad", icono: Scale, formato: valor, subtitulo: "Flujo de efectivo", reporte: "REP-03" },
];

const FLECHAS = { sube: ArrowUp, baja: ArrowDown, igual: Equal };
const DIRECCIONES = { sube: "Subió", baja: "Bajó", igual: "Sin cambio:" };

function Cambio({ datos, subirEsBueno, anterior }) {
  const c = comparar(datos, subirEsBueno);
  if (!c)
    return (
      <span className="dsh-cambio" title={anterior}>
        Sin comparación
      </span>
    );
  const Flecha = FLECHAS[c.direccion];
  const tono = c.favorable === null ? "" : c.favorable ? " dsh-cambio-favorable" : " dsh-cambio-desfavorable";
  return (
    <span className={`dsh-cambio${tono}`} title={anterior} aria-label={`${DIRECCIONES[c.direccion]} ${c.texto}`}>
      <Flecha size={14} aria-hidden="true" />
      {c.texto}
    </span>
  );
}

function Indicador({ indicador, datos, puede }) {
  const { clave, titulo, icono: Icono, formato, subtitulo, reporte, detalle, subirEsBueno } = indicador;
  return (
    <Tarjeta
      titulo={<><Icono size={18} aria-hidden="true" /> {titulo}</>}
      subtitulo={subtitulo}
      acciones={reporte && puede(reporte, "VER") && <Link to={`/rep/${reporte}`} className="dsh-ir">Ver reporte</Link>}
    >
      <dl className="dsh-indicador">
        {PERIODOS_INDICADOR.map(({ codigo, texto }) => {
          const p = datos.periodos[codigo];
          const cifra = p[clave];
          return (
            <div key={codigo}>
              <dt>
                {texto}
                {detalle && ` · ${detalle(cifra)}`}
              </dt>
              <dd className="dsh-indicador-valor">{formato(cifra.actual)}</dd>
              <dd>
                <Cambio datos={cifra} subirEsBueno={subirEsBueno}
                  anterior={`Anterior (${rango(p.desdeAnterior, p.hastaAnterior)}): ${formato(cifra.anterior)}`} />
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="dsh-nota">{notaDeHoy(clave, datos.hora)}</p>
    </Tarjeta>
  );
}

// Indicadores y gráficas con un solo filtro de sucursal (los bloques de abajo siguen con la sucursal de la sesión).
export default function Panel({ visible }) {
  const { puede } = useSesion();
  const [opciones, setOpciones] = useState(null);
  const [sucursal, setSucursal] = useState("");
  const filtro = parametrosDeSucursal(sucursal);
  const { datos, error, cargando } = useConsulta(dashboard.indicadores, filtro);

  useEffect(() => {
    let vigente = true;
    // Sin las opciones solo falta el selector: se sigue con la sucursal de la sesión
    dashboard.opciones().then((o) => vigente && setOpciones(o)).catch(() => {});
    return () => {
      vigente = false;
    };
  }, []);

  return (
    <div className="dsh-panel">
      {opciones?.mostrarFiltro && (
        <div className="filtros">
          <FiltroSucursal id="dsh-sucursal" opciones={opciones} valor={sucursal} alCambiar={setSucursal} />
        </div>
      )}
      <MensajeError error={error} />
      {!datos && cargando && <div className="cargando">Cargando…</div>}
      {datos && (
        <div className={`dsh-indicadores${cargando ? " dsh-actualizando" : ""}`}>
          {INDICADORES.filter((i) => datos.periodos.dia[i.clave]).map((i) => (
            <Indicador key={i.clave} indicador={i} datos={datos} puede={puede} />
          ))}
        </div>
      )}
      <Suspense fallback={<div className="cargando">Cargando gráficas…</div>}>
        <Graficas visible={visible} filtro={filtro} />
      </Suspense>
    </div>
  );
}
