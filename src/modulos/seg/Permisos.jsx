import { Save, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { iconoModulo } from "../../layout/navegacion.js";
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
    <Pagina>
      <Tarjeta>
        <div className="permisos-barra">
          <Campo
            id="p-rol"
            etiqueta="Rol"
            ayuda={cambiado ? "Guarde o descarte los cambios antes de cambiar de rol." : undefined}
          >
            <select
              id="p-rol"
              value={rolId}
              disabled={cambiado}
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
          </Campo>
          {!soloLectura && (
            <div className="grupo-botones">
              <Boton icono={Undo2} disabled={!cambiado || guardando} onClick={() => setMarcados(rol.original)}>
                Descartar cambios
              </Boton>
              <Boton variante="primario" icono={Save} disabled={!cambiado || guardando} onClick={guardar}>
                {guardando ? "Guardando…" : "Guardar"}
              </Boton>
            </div>
          )}
        </div>
      </Tarjeta>

      {rol?.esSistema && <Alerta tipo="info">El rol de sistema tiene todos los permisos y no se puede editar.</Alerta>}
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {matriz && rol && (
        <Tarjeta
          titulo="Permisos por pantalla"
          subtitulo="Marcar una acción marca también Ver; quitar Ver quita las demás de esa pantalla."
          sinRelleno
        >
          <Tabla etiqueta="Matriz de permisos" className="tabla-permisos">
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
            {grupos.map((g) => {
              const Icono = iconoModulo(g.codigo);
              return (
                <tbody key={g.codigo}>
                  <tr className="fila-grupo">
                    <th colSpan={columnas.length + 1} scope="colgroup">
                      <span className="permisos-modulo">
                        <Icono size={16} aria-hidden="true" />
                        {g.nombre}
                      </span>
                    </th>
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
                              aria-label={`${p.nombre}: ${NOMBRE_ACCION[a]}`}
                              checked={marcados.has(clave(p.codigo, a))}
                              disabled={soloLectura || guardando}
                              onChange={() => setMarcados((m) => alternarPermiso(m, p.codigo, a, p.acciones))}
                            />
                          ) : (
                            <span className="suave" aria-label="No aplica">
                              —
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </Tabla>
        </Tarjeta>
      )}
    </Pagina>
  );
}
