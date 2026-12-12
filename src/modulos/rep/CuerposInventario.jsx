import { Cifras, Seccion, TablaRep } from "./Comunes.jsx";
import { AvisoTope } from "./Cuerpos.jsx";
import { cantidad, claseCantidad, costo, fecha, fechaHora, TIPOS_MOVIMIENTO, valor } from "./rep.js";

// Cuerpos de REP-07 a REP-10 (Fase 8B): los mismos en pantalla y en la impresión (impresion = true: tablas simples;
// la API manda hasta 5,000 filas en las listas con tope).

const vacio = <span className="suave">—</span>;

// Con "Todas las sucursales" se muestra la sucursal de cada fila.
const todas = (r) => r.sucursal?.sucursalId == null;

function Articulo({ a }) {
  return (
    <>
      {a.codigo && <span className="suave">{a.codigo} · </span>}
      {a.nombre}
      {a.presentacion && <span className="suave"> · {a.presentacion}</span>}
    </>
  );
}

// ---------- REP-07 Existencias valorizadas ----------

function TablaExistencias({ r, listado, impresion, negativas }) {
  const t = todas(r);
  return (
    <>
      <AvisoTope listado={listado} impresion={impresion} que="artículos" />
      <TablaRep
        impresion={impresion}
        etiqueta={negativas ? "Existencias negativas" : "Existencias valorizadas"}
        hayFilas={listado.items.length > 0}
        vacia={negativas ? "No hay existencias negativas." : "No hay existencias."}
      >
        <thead>
          <tr>
            <th>Artículo</th>
            <th>Categoría</th>
            {t && <th>Sucursal</th>}
            <th className="numero">Existencia</th>
            {!negativas && <th className="numero">Costo promedio</th>}
            {!negativas && <th className="numero">Valor</th>}
          </tr>
        </thead>
        <tbody>
          {listado.items.map((x) => (
            <tr key={`${x.articuloId}-${x.sucursal}`}>
              <td>
                <Articulo a={x} />
                {!x.activo && <span className="etiqueta etiqueta-neutra rep-etiqueta-fila">Inactivo</span>}
              </td>
              <td>{x.categoria}</td>
              {t && <td>{x.sucursal}</td>}
              <td className={claseCantidad(x.cantidad)}>{cantidad(x.cantidad)}</td>
              {!negativas && <td className="numero nowrap">{costo(x.costoPromedio)}</td>}
              {!negativas && <td className="numero nowrap">{valor(x.valor)}</td>}
            </tr>
          ))}
        </tbody>
      </TablaRep>
    </>
  );
}

export function ExistenciasCuerpo({ r, impresion = false }) {
  const s = r.resumen;
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Valor del inventario", valor: valor(s.valor), nota: "Existencia × costo promedio", destacada: true },
          { etiqueta: "Artículos con existencia", valor: cantidad(s.articulos) },
          { etiqueta: "Unidades", valor: cantidad(s.unidades) },
          { etiqueta: "Existencias negativas", valor: cantidad(s.negativas), nota: "Aparte; sin valor" },
        ]}
      />
      <Seccion impresion={impresion} titulo="Por categoría">
        <TablaRep impresion={impresion} etiqueta="Existencias por categoría" hayFilas={r.categorias.length > 0} vacia="No hay existencias.">
          <thead>
            <tr>
              <th>Categoría</th>
              <th className="numero">Artículos</th>
              <th className="numero">Unidades</th>
              <th className="numero">Valor</th>
            </tr>
          </thead>
          <tbody>
            {r.categorias.map((c) => (
              <tr key={c.categoria}>
                <td>{c.categoria}</td>
                <td className="numero">{cantidad(c.articulos)}</td>
                <td className="numero">{cantidad(c.unidades)}</td>
                <td className="numero nowrap">{valor(c.valor)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>Total</th>
              <th className="numero nowrap">{valor(s.valor)}</th>
            </tr>
          </tfoot>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Existencias">
        <TablaExistencias r={r} listado={r.existencias} impresion={impresion} />
      </Seccion>
      {r.negativas.totalFilas > 0 && (
        <Seccion impresion={impresion} titulo="Existencias negativas (sin valor)">
          <TablaExistencias r={r} listado={r.negativas} impresion={impresion} negativas />
        </Seccion>
      )}
    </>
  );
}

// ---------- REP-08 Movimientos de inventario ----------

export function MovimientosCuerpo({ r, impresion = false }) {
  const s = r.resumen;
  const t = todas(r);
  const d = r.detalle;
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Movimientos", valor: cantidad(s.movimientos), destacada: true },
          { etiqueta: "Entradas", valor: cantidad(s.entradas), nota: valor(s.valorEntradas) },
          { etiqueta: "Salidas", valor: cantidad(s.salidas), nota: valor(s.valorSalidas) },
        ]}
      />
      <Seccion impresion={impresion} titulo="Por tipo">
        <TablaRep impresion={impresion} etiqueta="Movimientos por tipo">
          <thead>
            <tr>
              <th>Tipo</th>
              <th className="numero">Movimientos</th>
              <th className="numero">Entradas</th>
              <th className="numero">Salidas</th>
              <th className="numero">Valor al costo</th>
            </tr>
          </thead>
          <tbody>
            {r.tipos.map((x) => (
              <tr key={x.tipo}>
                <td>{TIPOS_MOVIMIENTO[x.tipo] ?? x.tipo}</td>
                <td className="numero">{cantidad(x.movimientos)}</td>
                <td className="numero">{x.entradas ? cantidad(x.entradas) : vacio}</td>
                <td className="numero">{x.salidas ? cantidad(x.salidas) : vacio}</td>
                <td className="numero nowrap">{valor(x.valor)}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Detalle">
        <AvisoTope listado={d} impresion={impresion} que="movimientos" />
        <TablaRep impresion={impresion} etiqueta="Detalle de movimientos" hayFilas={d.items.length > 0} vacia="No hay movimientos en el período.">
          <thead>
            <tr>
              <th>Fecha</th>
              {t && <th>Sucursal</th>}
              <th>Artículo</th>
              <th>Tipo</th>
              <th>Documento</th>
              <th className="numero">Entrada</th>
              <th className="numero">Salida</th>
              <th className="numero">Costo</th>
              <th className="numero">Valor</th>
              <th className="numero">Existencia</th>
              <th>Usuario</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((m) => (
              <tr key={m.movimientoId}>
                <td className="nowrap">{fechaHora(m.fecha)}</td>
                {t && <td>{m.sucursal}</td>}
                <td>
                  <Articulo a={m} />
                </td>
                <td>{TIPOS_MOVIMIENTO[m.tipo] ?? m.tipo}</td>
                <td>{m.documento ?? vacio}</td>
                <td className="numero">{m.entrada != null ? cantidad(m.entrada) : vacio}</td>
                <td className="numero">{m.salida != null ? cantidad(m.salida) : vacio}</td>
                <td className="numero nowrap">{costo(m.costoUnitario)}</td>
                <td className="numero nowrap">{valor(m.valor)}</td>
                <td className={claseCantidad(m.existencia)}>{cantidad(m.existencia)}</td>
                <td>{m.usuario ?? vacio}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-09 Consumo interno ----------

export function ConsumoCuerpo({ r, impresion = false }) {
  const s = r.resumen;
  const t = todas(r);
  const d = r.detalle;
  const porArticulo = r.agrupar === "ARTICULO";
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Valor al costo", valor: valor(s.valor), nota: "Solo consumo interno (EGR-02)", destacada: true },
          { etiqueta: "Consumos", valor: cantidad(s.consumos) },
          { etiqueta: "Unidades", valor: cantidad(s.unidades) },
          { etiqueta: "Anulados", valor: valor(r.anulados.total), nota: `${cantidad(r.anulados.cantidad)} consumos; no suman` },
        ]}
      />
      <Seccion impresion={impresion} titulo={porArticulo ? "Por artículo" : "Por paciente"}>
        <TablaRep impresion={impresion} etiqueta="Consumo agrupado" hayFilas={r.grupos.length > 0} vacia="No hay consumos en el período.">
          <thead>
            <tr>
              <th>{porArticulo ? "Artículo" : "Paciente"}</th>
              {!porArticulo && <th>Identificación</th>}
              <th className="numero">Consumos</th>
              <th className="numero">Unidades</th>
              <th className="numero">Valor al costo</th>
            </tr>
          </thead>
          <tbody>
            {r.grupos.map((g) => (
              <tr key={g.clave || "sin"}>
                <td>{porArticulo ? <Articulo a={{ ...g, nombre: g.etiqueta }} /> : g.etiqueta}</td>
                {!porArticulo && <td>{g.identificacion ?? vacio}</td>}
                <td className="numero">{cantidad(g.consumos)}</td>
                <td className="numero">{cantidad(g.unidades)}</td>
                <td className="numero nowrap">{valor(g.valor)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={porArticulo ? 3 : 4}>Total</th>
              <th className="numero nowrap">{valor(s.valor)}</th>
            </tr>
          </tfoot>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo="Detalle">
        <AvisoTope listado={d} impresion={impresion} que="líneas" />
        <TablaRep impresion={impresion} etiqueta="Detalle del consumo" hayFilas={d.items.length > 0} vacia="No hay consumos en el período.">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Consumo</th>
              {t && <th>Sucursal</th>}
              <th>Paciente</th>
              <th>Artículo</th>
              <th className="numero">Cantidad</th>
              <th className="numero">Costo</th>
              <th className="numero">Valor</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((x) => (
              <tr key={`${x.consumoId}-${x.articuloId}`}>
                <td className="nowrap">{fecha(x.fecha)}</td>
                <td className="nowrap">N.º {x.consumoId}</td>
                {t && <td>{x.sucursal}</td>}
                <td>{x.paciente ?? vacio}</td>
                <td>
                  <Articulo a={x} />
                </td>
                <td className="numero">{cantidad(x.cantidad)}</td>
                <td className="numero nowrap">{costo(x.costoUnitario)}</td>
                <td className="numero nowrap">{valor(x.importe)}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}

// ---------- REP-10 Artículos más vendidos y consumidos ----------

export function MasMovidosCuerpo({ r, impresion = false }) {
  const v = r.vendidos;
  const c = r.consumidos;
  return (
    <>
      <Cifras
        items={[
          { etiqueta: "Unidades vendidas", valor: cantidad(v.resumen.unidades), nota: `${cantidad(v.resumen.articulos)} artículos`, destacada: true },
          { etiqueta: "Ingresos por artículos", valor: valor(v.resumen.ingresos), nota: "Sin ISV" },
          { etiqueta: "Unidades consumidas", valor: cantidad(c.resumen.unidades), nota: `${cantidad(c.resumen.articulos)} artículos` },
          { etiqueta: "Consumo al costo", valor: valor(c.resumen.valor), nota: "Consumo interno y no cobrados" },
        ]}
      />
      <Seccion impresion={impresion} titulo={`Más vendidos (los ${r.top} primeros)`}>
        <TablaRep impresion={impresion} etiqueta="Más vendidos" hayFilas={v.items.length > 0} vacia="No hay ventas de artículos en el período.">
          <thead>
            <tr>
              <th className="numero">#</th>
              <th>Artículo</th>
              <th className="numero">Cantidad</th>
              <th className="numero">Documentos</th>
              <th className="numero">Ingresos</th>
            </tr>
          </thead>
          <tbody>
            {v.items.map((x) => (
              <tr key={x.articuloId}>
                <td className="numero">{x.posicion}</td>
                <td>
                  <Articulo a={x} />
                </td>
                <td className="numero">{cantidad(x.cantidad)}</td>
                <td className="numero">{cantidad(x.documentos)}</td>
                <td className="numero nowrap">{valor(x.ingresos)}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
      <Seccion impresion={impresion} titulo={`Más consumidos (los ${r.top} primeros)`}>
        <TablaRep impresion={impresion} etiqueta="Más consumidos" hayFilas={c.items.length > 0} vacia="No hay consumos en el período.">
          <thead>
            <tr>
              <th className="numero">#</th>
              <th>Artículo</th>
              <th className="numero">Cantidad</th>
              <th className="numero">Consumo interno</th>
              <th className="numero">No cobrados</th>
              <th className="numero">Valor al costo</th>
            </tr>
          </thead>
          <tbody>
            {c.items.map((x) => (
              <tr key={x.articuloId}>
                <td className="numero">{x.posicion}</td>
                <td>
                  <Articulo a={x} />
                </td>
                <td className="numero">{cantidad(x.cantidad)}</td>
                <td className="numero">{cantidad(x.cantidadConsumo)}</td>
                <td className="numero">{cantidad(x.cantidadNoCobrada)}</td>
                <td className="numero nowrap">{valor(x.valor)}</td>
              </tr>
            ))}
          </tbody>
        </TablaRep>
      </Seccion>
    </>
  );
}
