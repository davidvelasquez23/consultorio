import { describe, expect, it } from "vitest";
import { cumpleEstado, ESTADO_POR_OMISION, OPCIONES_ESTADO } from "./estado.js";

describe("filtro de estado", () => {
  it("ofrece Activos, Inactivos y Todos, con Activos por omisión", () => {
    expect(OPCIONES_ESTADO.map((o) => o.texto)).toEqual(["Activos", "Inactivos", "Todos"]);
    expect(ESTADO_POR_OMISION).toBe("true");
  });

  it("filtra una lista en el navegador", () => {
    expect(cumpleEstado(true, "true")).toBe(true);
    expect(cumpleEstado(false, "true")).toBe(false);
    expect(cumpleEstado(false, "false")).toBe(true);
    expect(cumpleEstado(true, "false")).toBe(false);
    expect(cumpleEstado(false, "")).toBe(true);
  });
});
