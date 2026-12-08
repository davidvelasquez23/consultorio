import Tabla from "../../componentes/Tabla.jsx";
import { dinero, ESTADOS_DOCUMENTO, fechaHora, monto, TIPOS_DOCUMENTO } from "./fac.js";

const vacio = <span className="suave">—</span>;

export function EtiquetaEstado({ estado }) {
  const e = ESTADOS_DOCUMENTO[estado] ?? { texto: estado, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// Detalle de un documento (FAC-03 y FAC-04): datos, líneas, totales, pagos, egreso de las no cobradas y anulación.
export default function DetalleDocumento({ d }) {
  const t = d.totales;
  const esFactura = d.tipo === "FACTURA";
  return (
    <>
      <dl className="fac-datos">
        <dt>Documento</dt>
        <dd>
          <strong>
            {TIPOS_DOCUMENTO[d.tipo]} {d.numeroDocumento}
          </strong>{" "}
          <EtiquetaEstado estado={d.estado} />
        </dd>
        <dt>Fecha</dt>
        <dd>{fechaHora(d.fecha)}</dd>
        {d.cai && (
          <>
            <dt>CAI</dt>
            <dd>{d.cai}</dd>
          </>
        )}
        <dt>Cliente</dt>
        <dd>
          {d.clienteNombre}
          {d.clienteRtn && <span className="suave"> · RTN {d.clienteRtn}</span>}
        </dd>
        <dt>Paciente</dt>
        <dd>{d.pacienteNombre ?? vacio}</dd>
        <dt>Médico</dt>
        <dd>{d.medicoNombre ?? vacio}</dd>
        <dt>Emitió</dt>
        <dd>
          {d.usuarioNombre}
          {d.sinStock && <span className="suave"> · emitido sin existencia</span>}
        </dd>
        <dt>Pagos</dt>
        <dd>{d.pagos.map((p) => `${p.formaPago} ${dinero(p.monto)}`).join(" · ")}</dd>
        {d.egreso && (
          <>
            <dt>Insumos no cobrados</dt>
            <dd>
              Egreso al costo {dinero(d.egreso.monto)} · {d.egreso.estado === "ANULADO" ? "anulado" : "vigente"}
            </dd>
          </>
        )}
        {d.estado === "ANULADO" && (
          <>
            <dt>Anuló</dt>
            <dd>
              {d.usuarioAnulacion} <span className="suave">· {fechaHora(d.fechaAnulacion)}</span>
            </dd>
            <dt>Motivo</dt>
            <dd>{d.motivoAnulacion}</dd>
          </>
        )}
      </dl>
      <Tabla etiqueta="Líneas del documento" hayFilas={d.lineas.length > 0}>
        <thead>
          <tr>
            <th className="numero">Cant.</th>
            <th>Descripción</th>
            <th className="numero">Precio</th>
            <th className="numero">Descuento</th>
            <th>Impuesto</th>
            <th className="numero">Importe</th>
          </tr>
        </thead>
        <tbody>
          {d.lineas.map((l) => (
            <tr key={l.orden}>
              <td className="numero">{l.cantidad}</td>
              <td>
                {l.descripcion}
                {l.noCobrado && <span className="suave"> (sin cargo)</span>}
              </td>
              <td className="numero nowrap">{monto(l.precio)}</td>
              <td className="numero nowrap">{monto(l.descuento)}</td>
              <td className="nowrap">{l.impuestoCodigo === "EXENTO" ? "Exento" : `ISV ${Number(l.impuestoPorcentaje)} %`}</td>
              <td className="numero nowrap">{monto(l.importe)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {esFactura && (
            <>
              <tr>
                <th colSpan={5}>Exento · gravado {Number(t.porcentaje15)} % · gravado {Number(t.porcentaje18)} %</th>
                <th className="numero nowrap">
                  {monto(t.exento)} · {monto(t.gravado15)} · {monto(t.gravado18)}
                </th>
              </tr>
              <tr>
                <th colSpan={5}>
                  ISV {Number(t.porcentaje15)} % · ISV {Number(t.porcentaje18)} %
                </th>
                <th className="numero nowrap">
                  {monto(t.isv15)} · {monto(t.isv18)}
                </th>
              </tr>
            </>
          )}
          <tr>
            <th colSpan={5}>Total</th>
            <th className="numero nowrap">{dinero(t.total)}</th>
          </tr>
        </tfoot>
      </Tabla>
    </>
  );
}
