import { useCallback, useEffect, useRef, useState } from "react";
import { reportes } from "../../services/rep.js";
import { obtenerFechaSistema } from "../../services/sistema.js";

// Ganchos comunes de REP-01 a REP-06.

// Opciones del filtro de sucursal, "hoy" de Honduras (nunca del reloj del navegador) y el último mes cerrado
// ("yyyy-MM" o null). alCargar recibe { opciones, hoy, ultimoMesCerrado } una vez, para fijar los filtros iniciales y hacer la primera consulta.
export function useBase(alError, alCargar) {
  const [base, setBase] = useState(null);
  const callbacks = useRef({ alError, alCargar });
  useEffect(() => {
    callbacks.current = { alError, alCargar };
  });
  useEffect(() => {
    let vigente = true;
    Promise.all([reportes.opciones(), obtenerFechaSistema()])
      .then(([opciones, f]) => {
        if (!vigente) return;
        const b = { opciones, hoy: f.hoy, ultimoMesCerrado: f.ultimoMesCerrado ?? null };
        setBase(b);
        callbacks.current.alCargar?.(b);
      })
      .catch((e) => vigente && callbacks.current.alError(e));
    return () => {
      vigente = false;
    };
  }, []);
  return base;
}

// Consulta de un reporte: guarda el resultado y los parámetros con que se pidió (la impresión usa los mismos).
// Una respuesta vieja no pisa a una más nueva.
export function useReporte(pedir) {
  const [estado, setEstado] = useState({ datos: null, parametros: null });
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const ultima = useRef(0);
  const ejecutar = useCallback(
    (parametros) => {
      const n = ++ultima.current;
      setError(null);
      setCargando(true);
      return pedir(parametros)
        .then((datos) => n === ultima.current && setEstado({ datos, parametros }))
        .catch((e) => {
          if (n !== ultima.current) return;
          setEstado({ datos: null, parametros: null });
          setError(e);
        })
        .finally(() => n === ultima.current && setCargando(false));
    },
    [pedir]
  );
  return { ...estado, error, setError, cargando, ejecutar };
}
