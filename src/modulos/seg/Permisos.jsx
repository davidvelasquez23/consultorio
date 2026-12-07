import { useEffect, useMemo, useState } from "react";
import MensajeError from "../../componentes/MensajeError.jsx";
import {
  agruparPorModulo,
  alternarPermiso,
  clave,
  conjuntoDePermisos,
  listaDePermisos,
  mismosPermisos,
  NOMBRE_ACCION,
  ORDEN_ACCIONES,
} from "../../seguridad/permisos.js";
import { useSesion } from "../../seguridad/sesion.js";
import { guardarPermisos, obtenerMatriz, obtenerPermisosRol } from "../../services/seg.js";

const P = "SEG-04";

// SEG-04 Permisos: matriz rol × pantalla × acción, solo con las acciones aplicables.
// El rol de sistema tiene todo y no se edita (F2-1).
export default function Permisos() {
  const { puede } = useSesion();
  const [matriz, setMatriz] = useState(null);
  const [rolId, setRolId] = useState("");
  const [rol, setRol] = useState(null); // { esSistema, original: Set }
  const [marcados, setMarcados] = useState(new Set());
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    obtenerMatriz()
      .then((m) => {
        setMatriz(m);
        const inicial = m.roles.find((r) => !r.esSistema && r.activo) ?? m.roles[0];
        if (inicial) setRolId(String(inicial.rolId));
      })
      .catch(setError);
  }, []);

  useEffect(() => {
    if (!rolId) return;
    let vigente = true;
    obtenerPermisosRol(rolId)
      .then((r) => {
        if (!vigente) return;
        const c = conjuntoDePermisos(r.permisos);
        setRol({ esSistema: r.esSistema, original: c });
        setMarcados(c);
      })
      .catch((e) => vigente && setError(e));
    return () => {
      vigente = false;
    };
  }, [rolId]);

  const columnas = useMemo(
    () => ORDEN_ACCIONES.filter((a) => matriz?.pantallas.some((p) => p.acciones.includes(a))),
    [matriz]
  );
  const grupos = useMemo(() => agruparPorModulo(matriz?.pantallas ?? []), [matriz]);

  const soloLectura = !puede(P, "EDITAR") || !rol || rol.esSistema;
  const cambiado = rol && !mismosPermisos(marcados, rol.original);

  async function guardar() {
    setError(null);
    setAviso(null);
    setGuardando(true);
    try {
      const r = await guardarPermisos(Number(rolId), listaDePermisos(marcados));
      const c = conjuntoDePermisos(r.permisos);
      setRol({ esSistema: r.esSistema, original: c });
      setMarcados(c);
      setAviso("Permisos guardados. Aplican de inmediato.");
    } catch (e) {
      setError(e);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <header className="encabezado-pantalla">
        <h1>Permisos</h1>
      </header>
      <section className="cuerpo-pantalla">
        <div className="barra">
          <div className="campo">
            <label htmlFor="p-rol">Rol</label>
            <select
              id="p-rol"
              value={rolId}
              disabled={cambiado}
              title={cambiado ? "Guarde o descarte los cambios antes de cambiar de rol." : undefined}
              onChange={(e) => {
                setAviso(null);
                setError(null);
                setRol(null);
                setRolId(e.target.value);
              }}
            >
              {matriz?.roles.map((r) => (
                <option key={r.rolId} value={r.rolId}>
                  {r.nombre}
                  {r.activo ? "" : " (inactivo)"}
                </option>
              ))}
            </select>
          </div>
          {!soloLectura && (
            <div className="barra-derecha acciones-fila">
              <button type="button" className="boton" disabled={!cambiado || guardando} onClick={() => setMarcados(rol.original)}>
                Descartar cambios
              </button>
              <button type="button" className="boton boton-primario" disabled={!cambiado || guardando} onClick={guardar}>
                {guardando ? "Guardando…" : "Guardar"}
              </button>
            </div>
          )}
        </div>

        {rol?.esSistema && (
          <div className="alerta alerta-aviso aviso-tope">
            El rol de sistema tiene todos los permisos y no se puede editar.
          </div>
        )}
        {aviso && <div className="alerta alerta-exito aviso-tope">{aviso}</div>}
        <MensajeError error={error} />

        {matriz && rol && (
          <div className="tarjeta">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Pantalla</th>
                  {columnas.map((a) => (
                    <th key={a} className="centro">
                      {NOMBRE_ACCION[a]}
                    </th>
                  ))}
                </tr>
              </thead>
              {grupos.map((g) => (
                <tbody key={g.codigo}>
                  <tr>
                    <th colSpan={columnas.length + 1}>{g.nombre}</th>
                  </tr>
                  {g.pantallas.map((p) => (
                    <tr key={p.codigo}>
                      <td>
                        <span className="suave">{p.codigo}</span> {p.nombre}{" "}
                        {!p.habilitada && <span className="etiqueta etiqueta-neutra">Próximamente</span>}
                      </td>
                      {columnas.map((a) => (
                        <td key={a} className="centro">
                          {p.acciones.includes(a) ? (
                            <input
                              type="checkbox"
                              aria-label={`${p.codigo} ${NOMBRE_ACCION[a]}`}
                              checked={marcados.has(clave(p.codigo, a))}
                              disabled={soloLectura || guardando}
                              onChange={() => setMarcados((m) => alternarPermiso(m, p.codigo, a, p.acciones))}
                            />
                          ) : (
                            <span className="suave">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        )}
      </section>
    </>
  );
}
