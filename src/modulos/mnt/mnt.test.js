import { describe, expect, it } from "vitest";
import {
  aNumero,
  dinero,
  errorDeCosto,
  errorDeMinima,
  errorDePorcentaje,
  errorDePrecio,
  errorDeRtn,
  limpiarRtn,
  nombreMedico,
  opcional,
  porcentaje,
} from "./mnt.js";

describe("números", () => {
  it("lee precios con coma de miles y rechaza texto", () => {
    expect(aNumero(" 1,234.50 ")).toBe(1234.5);
    expect(aNumero("85")).toBe(85);
    expect(aNumero("")).toBeNull();
    expect(aNumero("12a")).toBeNull();
    expect(aNumero("-5")).toBeNull();
  });

  it("formatea lempiras y porcentajes", () => {
    expect(dinero(1234.5)).toBe("L 1,234.50");
    expect(dinero(0)).toBe("L 0.00");
    expect(porcentaje(15)).toBe("15 %");
    expect(porcentaje(15.5)).toBe("15.5 %");
  });
});

describe("precio, costo y porcentaje", () => {
  it("el precio sin ISV es mayor que 0 con dos decimales", () => {
    expect(errorDePrecio("250.00")).toBeNull();
    expect(errorDePrecio("0")).toMatch(/mayor que 0/);
    expect(errorDePrecio("1.005")).toMatch(/dos decimales/);
    expect(errorDePrecio("")).not.toBeNull();
  });

  it("el costo admite 0 para muestras médicas", () => {
    expect(errorDeCosto("0")).toBeNull();
    expect(errorDeCosto("12.345678")).toBeNull();
    expect(errorDeCosto("")).not.toBeNull();
  });

  it("el exento es 0 % y un ISV va de más de 0 a 100", () => {
    expect(errorDePorcentaje("0", true)).toBeNull();
    expect(errorDePorcentaje("15", true)).not.toBeNull();
    expect(errorDePorcentaje("15", false)).toBeNull();
    expect(errorDePorcentaje("0", false)).not.toBeNull();
    expect(errorDePorcentaje("100.01", false)).not.toBeNull();
    expect(errorDePorcentaje("15.125", false)).toMatch(/dos decimales/);
  });
});

describe("existencia mínima", () => {
  it("es entera y solo aplica con control de inventario", () => {
    expect(errorDeMinima("5", true)).toBeNull();
    expect(errorDeMinima("0", false)).toBeNull();
    expect(errorDeMinima("5", false)).toMatch(/controlan inventario/);
    expect(errorDeMinima("1.5", true)).not.toBeNull();
    expect(errorDeMinima("", true)).not.toBeNull();
  });
});

describe("RTN, nombres y opcionales", () => {
  it("el RTN es opcional o de 14 dígitos sin guiones", () => {
    expect(limpiarRtn("0801-1990-123456")).toBe("08011990123456");
    expect(limpiarRtn("080119901234567")).toBe("08011990123456");
    expect(errorDeRtn("")).toBeNull();
    expect(errorDeRtn("08011990123456")).toBeNull();
    expect(errorDeRtn("0801")).not.toBeNull();
  });

  it("el nombre del médico lleva el título si hay", () => {
    expect(nombreMedico("Dra.", "Ana López")).toBe("Dra. Ana López");
    expect(nombreMedico("", " Ana López ")).toBe("Ana López");
    expect(nombreMedico(null, "Ana")).toBe("Ana");
  });

  it("los textos vacíos viajan como null", () => {
    expect(opcional("  ")).toBeNull();
    expect(opcional(" Caja ")).toBe("Caja");
    expect(opcional(undefined)).toBeNull();
  });
});
