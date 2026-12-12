import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { gastos as api } from "../../services/egr.js";
import {
  categoriasElegibles,
  datosDeGasto,
  edicionDeGasto,
  errorDeComprobante,
  erroresDeGasto,
  gastoParaEnviar,
  limpiarMonto,
  MAX_DESCRIPCION,
  MAX_NUMERO_DOCUMENTO,
} from "./egr.js";

// EGR-01 · CREAR y EDITAR: gasto manual de la sucursal de la sesión. La fecha no puede ser futura; el número
// de documento exige el proveedor y no se repite con otro gasto ni con una compra vigentes (lo revisa la base).
// Al crear, el comprobante es opcional (se puede agregar después). Al editar, la fecha y el monto solo en el mes
// en curso; con el mes cerrado, solo la descripción.
export default function FormularioGasto({ hoy, ultimoMesCerrado = null, opciones, gasto = null, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState(() => datosDeGasto(gasto, hoy));
  const [archivo, setArchivo] = useState(null);
  const [revisar, setRevisar] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const edicion = gasto ? edicionDeGasto(gasto) : null;
  const bloqueaDatos = Boolean(edicion && !edicion.datos);
  const bloqueaFechaMonto = Boolean(edicion && !edicion.fechaMonto);
  const errores = erroresDeGasto(datos, hoy, edicion, ultimoMesCerrado);
  const errorArchivo = archivo ? errorDeComprobante(archivo) : null;
  const errorDe = (campo) => (revisar ? errores[campo] : null);
  // Al editar, la categoría y el proveedor del gasto se muestran aunque ya no estén activos.
  const elegibles = categoriasElegibles(opciones.categorias, gasto?.categoriaGastoId ?? null);
  const categorias =
    gasto && !elegibles.some((c) => c.categoriaGastoId === gasto.categoriaGastoId)
      ? [...elegibles, { categoriaGastoId: gasto.categoriaGastoId, nombre: gasto.categoria }]
      : elegibles;
  const proveedores =
    gasto?.proveedorId && !opciones.proveedores.some((p) => p.proveedorId === gasto.proveedorId)
      ? [...opciones.proveedores, { proveedorId: gasto.proveedorId, nombre: gasto.proveedor }]
      : opciones.proveedores;
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setRevisar(true);
    if (Object.keys(errores).length || errorArchivo) return;
    setError(null);
    setEnviando(true);
    try {
      const cuerpo = gastoParaEnviar(datos);
      alGuardar(gasto ? await api.editar(gasto.egresoId, cuerpo) : await api.crear(cuerpo, archivo));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={gasto ? "Editar gasto" : "Nuevo gasto"} alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        {bloqueaDatos && <Alerta tipo="info">El mes del gasto está cerrado: solo se cambia la descripción.</Alerta>}
        {!bloqueaDatos && bloqueaFechaMonto && (
          <Alerta tipo="info">La fecha y el monto solo se editan en un gasto del mes en curso.</Alerta>
        )}
        <div className="egr-rejilla">
          <Campo id="ga-f-categoria" etiqueta="Categoría" error={errorDe("categoria")}>
            <select
              id="ga-f-categoria"
              value={datos.categoriaGastoId}
              disabled={bloqueaDatos}
              onChange={cambiar("categoriaGastoId")}
              autoFocus
            >
              <option value="">Elija…</option>
              {categorias.map((c) => (
                <option key={c.categoriaGastoId} value={c.categoriaGastoId}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="ga-f-fecha" etiqueta="Fecha" error={errorDe("fecha")}>
            <input
              id="ga-f-fecha"
              type="date"
              value={datos.fecha}
              max={hoy ?? undefined}
              disabled={bloqueaFechaMonto}
              onChange={cambiar("fecha")}
            />
          </Campo>
          <Campo id="ga-f-monto" etiqueta="Monto (L)" error={errorDe("monto")}>
            <input
              id="ga-f-monto"
              inputMode="decimal"
              value={datos.monto}
              placeholder="0.00"
              disabled={bloqueaFechaMonto}
              onChange={(e) => setDatos({ ...datos, monto: limpiarMonto(e.target.value) })}
            />
          </Campo>
          <Campo id="ga-f-proveedor" etiqueta="Proveedor (opcional)">
            <select id="ga-f-proveedor" value={datos.proveedorId} disabled={bloqueaDatos} onChange={cambiar("proveedorId")}>
              <option value="">Sin proveedor</option>
              {proveedores.map((p) => (
                <option key={p.proveedorId} value={p.proveedorId}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            id="ga-f-numero"
            etiqueta="Número de documento (opcional)"
            ayuda="Factura o recibo del proveedor."
            error={errorDe("numero")}
            className="egr-ancho"
          >
            <input
              id="ga-f-numero"
              value={datos.numeroDocumento}
              maxLength={MAX_NUMERO_DOCUMENTO}
              disabled={bloqueaDatos}
              onChange={cambiar("numeroDocumento")}
            />
          </Campo>
          <Campo id="ga-f-descripcion" etiqueta="Descripción" error={errorDe("descripcion")} className="egr-ancho">
            <textarea
              id="ga-f-descripcion"
              rows={2}
              maxLength={MAX_DESCRIPCION}
              value={datos.descripcion}
              onChange={cambiar("descripcion")}
            />
          </Campo>
          {!gasto && (
            <Campo
              id="ga-f-archivo"
              etiqueta="Comprobante (opcional: PDF, JPG o PNG, hasta 10 MB)"
              error={errorArchivo}
              className="egr-ancho"
            >
              <input
                id="ga-f-archivo"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              />
            </Campo>
          )}
        </div>
        {opciones.proveedores.length === 0 && (
          <p className="suave">No hay proveedores activos; se registran en Mantenimientos · Proveedores.</p>
        )}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Guardando…" : gasto ? "Guardar cambios" : "Registrar gasto"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
