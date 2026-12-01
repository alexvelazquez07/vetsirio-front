import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CLAVE = "vetsirio:modo-color";
const originalMatchMedia = window.matchMedia;

async function cargarModulo(): Promise<typeof import("./color-mode")> {
  vi.resetModules();
  return await import("./color-mode");
}

function simularPreferenciaOscura(oscuro: boolean): void {
  window.matchMedia = vi.fn().mockImplementation((consulta: string) => ({
    matches: oscuro && consulta.includes("dark"),
    media: consulta,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function modoAplicado(): string | undefined {
  return document.documentElement.dataset.modo;
}

describe("modo de color", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    delete document.documentElement.dataset.modo;
    document.documentElement.style.colorScheme = "";
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("arranca en claro cuando no hay preferencia guardada ni del sistema", async () => {
    simularPreferenciaOscura(false);
    await cargarModulo();

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(modoAplicado()).toBe("claro");
  });

  it("respeta la preferencia oscura del sistema", async () => {
    simularPreferenciaOscura(true);
    await cargarModulo();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(modoAplicado()).toBe("oscuro");
  });

  it("recuerda en localStorage el modo elegido", async () => {
    simularPreferenciaOscura(false);
    window.localStorage.setItem(CLAVE, "oscuro");
    await cargarModulo();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("alterna y persiste el modo", async () => {
    simularPreferenciaOscura(false);
    const { alternarModo } = await cargarModulo();

    alternarModo();

    expect(modoAplicado()).toBe("oscuro");
    expect(window.localStorage.getItem(CLAVE)).toBe("oscuro");

    alternarModo();

    expect(modoAplicado()).toBe("claro");
    expect(window.localStorage.getItem(CLAVE)).toBe("claro");
  });

  it("aplica un modo puntual sin alternar", async () => {
    simularPreferenciaOscura(false);
    const { establecerModo } = await cargarModulo();

    establecerModo("oscuro");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem(CLAVE)).toBe("oscuro");
  });
});
