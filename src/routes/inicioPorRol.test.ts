import { describe, expect, it } from "vitest";

import { rutaInicio } from "./inicioPorRol";

describe("rutaInicio", () => {
  it("manda al peluquero directo a Grooming", () => {
    expect(rutaInicio("peluquero", () => true)).toBe("/grooming");
  });

  it("manda a recepción a Agenda y a farmacia a Productos", () => {
    expect(rutaInicio("recepcionista", () => true)).toBe("/agenda");
    expect(rutaInicio("farmacia", () => true)).toBe("/productos");
  });

  it("deja al admin y al veterinario en el panel general", () => {
    expect(rutaInicio("admin", () => true)).toBe("/");
    expect(rutaInicio("veterinario", () => true)).toBe("/");
  });

  it("vuelve al panel general si el rol perdió el permiso del destino", () => {
    expect(rutaInicio("peluquero", () => false)).toBe("/");
  });

  it("vuelve al panel general con un rol desconocido o sin rol", () => {
    expect(rutaInicio("rol-inexistente", () => true)).toBe("/");
    expect(rutaInicio(null, () => true)).toBe("/");
  });

  it("confía en el reparto del seed cuando no se pasan permisos", () => {
    expect(rutaInicio("peluquero")).toBe("/grooming");
  });
});
