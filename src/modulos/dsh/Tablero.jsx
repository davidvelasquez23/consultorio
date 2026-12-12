import Alerta from "../../componentes/Alerta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import Bloques from "./Bloques.jsx";
import { bloquesVisibles, hayBloques, panelVisible } from "./dsh.js";
import Panel from "./Panel.jsx";

// Lo que se ve en Inicio y en /dsh/DSH-01: indicadores, gráficas y bloques, cada uno según su permiso.
export default function Tablero({ avisarSinPermisos = false }) {
  const { puede } = useSesion();
  const panel = panelVisible(puede);
  const hayPanel = hayBloques(panel);
  const conBloques = hayBloques(bloquesVisibles(puede));
  if (!hayPanel && !conBloques)
    return avisarSinPermisos ? (
      <Alerta tipo="info">Su rol no tiene permiso para ninguno de los bloques del dashboard.</Alerta>
    ) : null;
  return (
    <>
      {hayPanel && <Panel visible={panel} />}
      {conBloques && <Bloques />}
    </>
  );
}
