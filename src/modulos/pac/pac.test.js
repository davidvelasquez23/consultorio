import { describe, expect, it } from "vitest";
import {
  avisoPacienteInactivo,
  cambioDeEstado,
  deshabilitadoSiInactivo,
  diaCodigo,
  diasDeVista,
  edad,
  errorDeIdentificacion,
  errorDeNacimiento,
  formatearIdentidad,
  franjas,
  limpiarIdentificacion,
  lunesDe,
  rangoDeVista,
  sumarDias,
  yaPaso,
} from "./pac.js";

describe("identificación", () => {
  it("da formato a la identidad mientras se escribe", () => {
    expect(formatearIdentidad("0801")).toBe("0801");
    expect(formatearIdentidad("080119")).toBe("0801-19");
    expect(formatearIdentidad("0801199012345")).toBe("0801-1990-12345");
    expect(formatearIdentidad("0801-1990-123456789")).toBe("0801-1990-12345");
  });

  it("limpia espacios y guiones, y el pasaporte va en mayúsculas", () => {
    expect(limpiarIdentificacion(" ab-12 3 ")).toBe("AB123");
  });

  it("es opcional, pero tipo y número van juntos y con su formato", () => {
    expect(errorDeIdentificacion("", "")).toBeNull();
    expect(errorDeIdentificacion("", "0801199012345")).toBe("Elija el tipo de identificación.");
    expect(errorDeIdentificacion("IDENTIDAD", "")).toBe("Escriba el número o deje el tipo vacío.");
    expect(errorDeIdentificacion("IDENTIDAD", "0801-1990-1234")).toMatch(/13 dígitos/);
    expect(errorDeIdentificacion("IDENTIDAD", "0801-1990-12345")).toBeNull();
    expect(errorDeIdentificacion("PASAPORTE", "AB#1")).toMatch(/letras y números/);
    expect(errorDeIdentificacion("PASAPORTE", "ab-123")).toBeNull();
  });

  it("la fecha de nacimiento no es futura ni anterior a 1900", () => {
    expect(errorDeNacimiento("", "2026-12-06")).toMatch(/obligatoria/);
    expect(errorDeNacimiento("2026-12-07", "2026-12-06")).toBe("No puede ser futura.");
    expect(errorDeNacimiento("1899-12-31", "2026-12-06")).toMatch(/1900/);
    expect(errorDeNacimiento("2026-12-06", "2026-12-06")).toBeNull();
  });
});

describe("edad", () => {
  it.each([
    ["1990-12-07", "2026-12-06", "35 años"],
    ["1990-12-06", "2026-12-06", "36 años"],
    ["2025-12-06", "2026-12-06", "1 año"],
    ["2026-04-10", "2026-12-06", "7 meses"],
    ["2026-11-06", "2026-12-06", "1 mes"],
    ["2026-11-20", "2026-12-06", "16 días"],
    ["2026-12-05", "2026-12-06", "1 día"],
  ])("%s a %s: %s", (nacimiento, hoy, esperado) => {
    expect(edad(nacimiento, hoy)).toBe(esperado);
  });
});

describe("agenda", () => {
  it("suma días y halla el lunes sin correrse por la zona", () => {
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(lunesDe("2026-12-06")).toBe("2026-11-30"); // domingo → lunes anterior
    expect(lunesDe("2026-12-07")).toBe("2026-12-07");
    expect(diaCodigo("2026-12-06")).toBe("DO");
    expect(diaCodigo("2026-12-12")).toBe("SA");
  });

  it("arma las franjas sin pasarse de la hora de fin", () => {
    expect(franjas("08:00", "10:00", 30)).toEqual(["08:00", "08:30", "09:00", "09:30"]);
    expect(franjas("08:00", "09:00", 45)).toEqual(["08:00"]);
  });

  it("la semana muestra solo los días de atención", () => {
    expect(diasDeVista("semana", "2026-12-09", ["LU", "MA", "MI", "JU", "VI", "SA"])).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
    ]);
    expect(diasDeVista("dia", "2026-12-13", ["LU"])).toEqual(["2026-12-13"]);
    expect(rangoDeVista("semana", "2026-12-09")).toEqual({ desde: "2026-12-07", hasta: "2026-12-13" });
  });

  it("sabe si una franja ya pasó", () => {
    expect(yaPaso("2026-12-06", "09:00", "2026-12-06T09:01:00")).toBe(true);
    expect(yaPaso("2026-12-06", "09:30", "2026-12-06T09:01:00")).toBe(false);
  });
});

describe("estado del paciente", () => {
  const p = { nombres: "Ana", apellidos: "López", activo: true, motivoEstado: null };

  it("un activo se desactiva y un inactivo se reactiva, con su mensaje", () => {
    expect(cambioDeEstado(p)).toMatchObject({ activo: false, boton: "Desactivar", mensaje: "Paciente Ana López desactivado." });
    expect(cambioDeEstado({ ...p, activo: false })).toMatchObject({
      activo: true,
      boton: "Reactivar",
      mensaje: "Paciente Ana López reactivado.",
    });
  });

  it("el aviso de inactivo lleva el motivo si lo hay", () => {
    expect(avisoPacienteInactivo({ ...p, activo: false, motivoEstado: "Se mudó" })).toMatch(/^Paciente inactivo \(Se mudó\):/);
    expect(avisoPacienteInactivo({ ...p, activo: false })).toMatch(/^Paciente inactivo:/);
  });

  it("los botones que registran algo nuevo se deshabilitan con aviso solo si está inactivo", () => {
    expect(deshabilitadoSiInactivo({ ...p, activo: true })).toEqual({});
    expect(deshabilitadoSiInactivo({ ...p, activo: false })).toEqual({
      disabled: true,
      title: "El paciente está inactivo: reactívelo en Pacientes.",
    });
  });
});
