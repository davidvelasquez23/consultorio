import { describe, expect, it } from "vitest";
import { muestraSelectorSucursal, muestraSucursalesEnUsuarios, sucursalPreseleccionada } from "./sucursales.js";

describe("sucursales", () => {
  it("preselecciona la última usada, o la primera", () => {
    const lista = [
      { sucursalId: 1, nombre: "Principal", ultima: false },
      { sucursalId: 2, nombre: "Norte", ultima: true },
    ];
    expect(sucursalPreseleccionada(lista)).toBe(2);
    expect(sucursalPreseleccionada(lista.map((s) => ({ ...s, ultima: false })))).toBe(1);
    expect(sucursalPreseleccionada([])).toBeNull();
    expect(sucursalPreseleccionada(undefined)).toBeNull();
  });

  it("con una sola sucursal no se muestra nada nuevo", () => {
    expect(muestraSelectorSucursal({ variasSucursales: false })).toBe(false);
    expect(muestraSelectorSucursal(null)).toBe(false);
    expect(muestraSelectorSucursal({ variasSucursales: true })).toBe(true);
    expect(muestraSucursalesEnUsuarios([{ id: 1 }])).toBe(false);
    expect(muestraSucursalesEnUsuarios(undefined)).toBe(false);
    expect(muestraSucursalesEnUsuarios([{ id: 1 }, { id: 2 }])).toBe(true);
  });
});
