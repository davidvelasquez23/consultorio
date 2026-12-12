import { useEffect, useState } from "react";

// Pide los datos cada vez que cambian los parámetros. Mientras llegan los nuevos se conservan los anteriores
// (cargando = true), y una respuesta vieja no pisa a una más nueva.
export function useConsulta(pedir, parametros) {
  const clave = JSON.stringify(parametros);
  const [estado, setEstado] = useState({ clave: null, datos: null, error: null });
  useEffect(() => {
    let vigente = true;
    pedir(JSON.parse(clave))
      .then((datos) => vigente && setEstado({ clave, datos, error: null }))
      .catch((error) => vigente && setEstado({ clave, datos: null, error }));
    return () => {
      vigente = false;
    };
  }, [pedir, clave]);
  return { datos: estado.datos, error: estado.error, cargando: estado.clave !== clave };
}
