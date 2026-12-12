import { useEffect, useState } from "react";
import { useSesion } from "../../seguridad/sesion.js";
import { atenciones as apiAtenciones, constancias as apiConstancias, notas as apiNotas } from "../../services/cli.js";

// Notas, constancias y acciones permitidas de una atención. null mientras carga; sin CLI-02 · VER no pide nada.
export function useNotasConstancias(atencionId) {
  const { puede } = useSesion();
  const ver = puede("CLI-02", "VER");
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!ver) return;
    Promise.all([apiNotas.listar(atencionId), apiConstancias.listar({ atencionId }), apiAtenciones.acciones(atencionId)])
      .then(([notas, constancias, acciones]) => setDatos({ notas, constancias: constancias.items, acciones }))
      .catch(setError);
  }, [atencionId, ver]);

  return { ver, datos, error };
}
