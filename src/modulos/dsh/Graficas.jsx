import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import MensajeError from "../../componentes/MensajeError.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { dashboard } from "../../services/dsh.js";
import { cantidad, etiquetaEje, etiquetaPunto, hayDatos, PERIODOS_GRAFICA, valor } from "./dsh.js";
import { useConsulta } from "./useConsulta.js";

// Los colores salen de las variables del tema (tema.css).
const PRINCIPAL = "var(--color-grafica-principal)";
const GASTOS = "var(--color-grafica-gastos)";
const LINEA = "var(--color-grafica-linea)";

const GRAFICAS = [
  {
    clave: "pacientes",
    titulo: "Pacientes",
    pedir: dashboard.graficaPacientes,
    formato: cantidad,
    enteros: true,
    series: [
      { clave: "atenciones", nombre: "Atenciones", tipo: "barra", color: PRINCIPAL },
      { clave: "nuevos", nombre: "Pacientes nuevos (todo el consultorio)", tipo: "linea", color: LINEA },
    ],
  },
  {
    clave: "ingresos",
    titulo: "Ingresos",
    pedir: dashboard.graficaIngresos,
    formato: valor,
    series: [{ clave: "ingresos", nombre: "Ingresos sin ISV", tipo: "linea", color: PRINCIPAL }],
  },
  {
    clave: "utilidad",
    titulo: "Ingresos contra gastos",
    pedir: dashboard.graficaUtilidad,
    formato: valor,
    ancha: true,
    series: [
      { clave: "ingresos", nombre: "Ingresos sin ISV", tipo: "barra", color: PRINCIPAL },
      { clave: "gastos", nombre: "Gastos y compras", tipo: "barra", color: GASTOS },
      { clave: "utilidad", nombre: "Utilidad", tipo: "linea", color: LINEA },
    ],
  },
];

function Marca({ serie }) {
  return (
    <span className={`dsh-marca${serie.tipo === "linea" ? " dsh-marca-linea" : ""}`} style={{ "--marca": serie.color }}
      aria-hidden="true" />
  );
}

function Globo({ active, payload, grafica, periodo }) {
  const punto = active && payload?.[0]?.payload;
  if (!punto) return null;
  return (
    <div className="dsh-globo">
      <span>{etiquetaPunto(periodo, punto)}</span>
      <ul>
        {grafica.series.map((s) => (
          <li key={s.clave}>
            <Marca serie={s} />
            {s.nombre}
            <strong>{grafica.formato(punto[s.clave])}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dibujo({ grafica, periodo, items }) {
  const texto = { fill: "var(--color-texto-suave)" };
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={items} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barGap={2} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="var(--color-borde)" />
        <XAxis dataKey="desde" tickFormatter={(d) => etiquetaEje(periodo, d)} tick={texto} tickLine={false}
          axisLine={{ stroke: "var(--color-borde)" }} minTickGap={14} />
        <YAxis width="auto" tickFormatter={cantidad} allowDecimals={!grafica.enteros} tick={texto} tickLine={false}
          axisLine={false} />
        <Tooltip content={<Globo grafica={grafica} periodo={periodo} />}
          cursor={{ fill: "var(--color-fondo)", stroke: "var(--color-borde)" }} />
        <ReferenceLine y={0} stroke="var(--color-texto-suave)" />
        {grafica.series.map((s) =>
          s.tipo === "barra" ? (
            <Bar key={s.clave} dataKey={s.clave} name={s.nombre} fill={s.color} maxBarSize={24} radius={[4, 4, 0, 0]}
              isAnimationActive={false} />
          ) : (
            <Line key={s.clave} dataKey={s.clave} name={s.nombre} stroke={s.color} strokeWidth={2} type="linear"
              dot={periodo === "DIA" ? false : { r: 4, fill: s.color, stroke: "var(--color-superficie)", strokeWidth: 2 }}
              activeDot={{ r: 5, fill: s.color, stroke: "var(--color-superficie)", strokeWidth: 2 }} isAnimationActive={false} />
          )
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function Grafica({ grafica, filtro }) {
  const [periodo, setPeriodo] = useState("DIA");
  const { datos, error, cargando } = useConsulta(grafica.pedir, { ...filtro, periodo });
  // Mientras llega el período nuevo se sigue viendo el anterior, con sus propias etiquetas
  const visto = datos?.periodo ?? periodo;
  const alcance = PERIODOS_GRAFICA.find((p) => p.codigo === visto).alcance;

  return (
    <Tarjeta
      className={grafica.ancha ? "dsh-grafica-ancha" : ""}
      titulo={grafica.titulo}
      subtitulo={alcance}
      acciones={
        <div className="dsh-periodos" role="group" aria-label={`Período de ${grafica.titulo}`}>
          {PERIODOS_GRAFICA.map((p) => (
            <button key={p.codigo} type="button" aria-pressed={p.codigo === periodo} onClick={() => setPeriodo(p.codigo)}>
              {p.texto}
            </button>
          ))}
        </div>
      }
    >
      <MensajeError error={error} />
      {!datos && cargando && <div className="dsh-lienzo dsh-lienzo-vacio">Cargando…</div>}
      {datos && (
        <div className={cargando ? "dsh-actualizando" : undefined}>
          {grafica.series.length > 1 && (
            <ul className="dsh-leyenda">
              {grafica.series.map((s) => (
                <li key={s.clave}>
                  <Marca serie={s} />
                  {s.nombre}
                </li>
              ))}
            </ul>
          )}
          {hayDatos(datos.items, grafica.series) ? (
            <div className="dsh-lienzo" role="group" aria-label={`Gráfica de ${grafica.titulo}. ${alcance}`}>
              <Dibujo grafica={grafica} periodo={visto} items={datos.items} />
            </div>
          ) : (
            <div className="dsh-lienzo dsh-lienzo-vacio">Sin datos en este período.</div>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

// Las gráficas que el rol puede ver (la API vuelve a validar el permiso de cada una).
export default function Graficas({ visible, filtro }) {
  return (
    <div className="dsh-graficas">
      {GRAFICAS.filter((g) => visible[g.clave]).map((g) => (
        <Grafica key={g.clave} grafica={g} filtro={filtro} />
      ))}
    </div>
  );
}
