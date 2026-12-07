import { createContext, useContext } from "react";

// Usuario actual y menú del rol, cargados por el Layout.
// menu === null mientras carga.
export const SesionContext = createContext({
  usuario: null,
  menu: null,
  puede: () => false,
  alCambiarSesion: () => {},
});

export const useSesion = () => useContext(SesionContext);
