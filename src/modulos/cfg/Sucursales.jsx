import { useState } from "react";
import Campo from "../../componentes/Campo.jsx";
import { sucursales } from "../../services/cfg.js";
import PantallaCatalogo, { FormularioModal } from "../mnt/PantallaCatalogo.jsx";
import { errorDeCodigoSucursal, errorDeEstablecimiento, limpiarCodigoSucursal, limpiarEstablecimiento } from "./cfg.js";

const vacio = <span className="suave">—</span>;
const opcional = (texto) => (texto.trim() === "" ? null : texto.trim());

// CFG-06 Sucursales (Fase 4C): código, nombre, dirección y teléfono (salen en las impresiones) y el
// establecimiento SAR de sus CAI. La base no deja desactivar la última activa ni una con una caja abierta
// (Fase 9B, el mensaje llega de la API), ni cambiar el establecimiento si la sucursal ya tiene CAI.
export default function Sucursales() {
  return (
    <PantallaCatalogo
      codigo="CFG-06"
      singular="sucursal"
      plural="Sucursales"
      genero="a"
      servicio={sucursales}
      idDe={(s) => s.sucursalId}
      nombreDe={(s) => s.nombre}
      placeholder="Código, nombre o dirección"
      columnas={[
        { titulo: "Código", celda: (s) => <strong>{s.codigo}</strong>, clase: "nowrap" },
        { titulo: "Nombre", celda: (s) => s.nombre },
        { titulo: "Dirección", celda: (s) => s.direccion ?? vacio },
        { titulo: "Teléfono", celda: (s) => s.telefono ?? vacio, clase: "nowrap" },
        { titulo: "Establecimiento", celda: (s) => s.establecimiento, clase: "nowrap centro" },
        { titulo: "Usuarios", celda: (s) => s.usuarios, clase: "centro" },
      ]}
      formulario={(p) => <FormularioSucursal {...p} />}
    />
  );
}

function FormularioSucursal({ item, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState({
    codigo: item?.codigo ?? "",
    nombre: item?.nombre ?? "",
    direccion: item?.direccion ?? "",
    telefono: item?.telefono ?? "",
    establecimiento: item?.establecimiento ?? "",
  });
  const cambiar = (campo, valor) => setDatos({ ...datos, [campo]: valor });
  const errorCodigo = errorDeCodigoSucursal(datos.codigo);
  const errorEstablecimiento = errorDeEstablecimiento(datos.establecimiento);
  const establecimientoFijo = Boolean(item?.tieneCai);

  return (
    <FormularioModal
      titulo={item ? `Editar ${item.nombre}` : "Nueva sucursal"}
      valido={!errorCodigo && datos.nombre.trim() !== "" && !errorEstablecimiento}
      alCerrar={alCerrar}
      alEnviar={() =>
        alGuardar({
          codigo: datos.codigo,
          nombre: datos.nombre.trim(),
          direccion: opcional(datos.direccion),
          telefono: opcional(datos.telefono),
          establecimiento: datos.establecimiento,
        })
      }
    >
      <div className="cfg-rejilla">
        <Campo id="s-codigo" etiqueta="Código" ayuda="2 a 10 letras o números." error={datos.codigo ? errorCodigo : null}>
          <input
            id="s-codigo"
            value={datos.codigo}
            onChange={(e) => cambiar("codigo", limpiarCodigoSucursal(e.target.value))}
            maxLength={10}
            autoFocus
          />
        </Campo>
        <Campo id="s-nombre" etiqueta="Nombre">
          <input id="s-nombre" value={datos.nombre} onChange={(e) => cambiar("nombre", e.target.value)} maxLength={100} />
        </Campo>
        <Campo id="s-direccion" etiqueta="Dirección (opcional)" ayuda="Sale en las impresiones." className="cfg-ancho-completo">
          <input id="s-direccion" value={datos.direccion} onChange={(e) => cambiar("direccion", e.target.value)} maxLength={300} />
        </Campo>
        <Campo id="s-telefono" etiqueta="Teléfono (opcional)">
          <input id="s-telefono" value={datos.telefono} onChange={(e) => cambiar("telefono", e.target.value)} maxLength={100} />
        </Campo>
        <Campo
          id="s-establecimiento"
          etiqueta="Establecimiento SAR"
          ayuda={establecimientoFijo ? "Ya tiene CAI registrados: no se puede cambiar." : "3 dígitos; el de los CAI de esta sucursal."}
          error={datos.establecimiento && !establecimientoFijo ? errorEstablecimiento : null}
        >
          <input
            id="s-establecimiento"
            inputMode="numeric"
            value={datos.establecimiento}
            onChange={(e) => cambiar("establecimiento", limpiarEstablecimiento(e.target.value))}
            readOnly={establecimientoFijo}
            maxLength={3}
          />
        </Campo>
      </div>
    </FormularioModal>
  );
}
