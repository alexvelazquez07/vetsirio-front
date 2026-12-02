import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";

/**
 * Regresión: la ruta `/` es el panel general para todos los roles.
 *
 * Antes, `/` reutilizaba el reparto de `routes/inicioPorRol.ts` y redirigía al
 * módulo del rol. Para un peluquero, "Inicio" en el menú navegaba a `/` y de
 * ahí volvía a `/grooming`: el ítem quedaba inalcanzable. El destino por rol
 * se aplica sólo después del login, no en la ruta.
 */

const httpMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api")>();
  return { ...actual, http: httpMock };
});

const perfilPeluquero = {
  usuario: {
    id: 10,
    nombre: "Javier",
    apellido: "Perez",
    email: "javier@vetsirio.com",
    telefono: "",
    fotoUrl: null,
    especialidad: null,
    colorAgenda: null,
    diasTrabajo: [1, 2, 3, 4, 5],
    debeCambiarPassword: false,
    ultimoAcceso: null,
    rol: {
      id: 5,
      nombre: "peluquero",
      descripcion: null,
      permisos: [
        { clave: "panel.ver", modulo: "panel", descripcion: null },
        { clave: "grooming.ver", modulo: "grooming", descripcion: null },
      ],
    },
  },
  veterinaria: {
    id: 5,
    ruc: "80023451",
    razonSocial: "Veterinaria Alex S.A",
    nombreComercial: "Vet-Demo",
    email: "admin@vetsirio.com",
    telefono: null,
    whatsapp: null,
    direccion: null,
    ciudad: null,
    departamento: null,
    logoUrl: null,
    colorPrimario: "#0D9E87",
    moneda: "PYG",
    plan: "basico",
    maxUsuarios: 3,
    timbradoNro: null,
    puntoVenta: null,
    establecimiento: null,
    timbradoFechaInicio: null,
    timbradoFechaVenc: null,
  },
  estadoSuscripcion: {
    plan: "basico",
    enTrial: false,
    expirado: false,
    suspendida: false,
    diasRestantes: 7,
    horasRestantes: 167,
    venceEn: null,
    enZonaDeAviso: false,
    motivoBloqueo: null,
    codigoBloqueo: null,
  },
};

beforeEach(() => {
  httpMock.get.mockReset();
});

describe("ruta de Inicio", () => {
  it("no rebota al módulo del rol y muestra el panel general", async () => {
    httpMock.get.mockImplementation(async (url: string) => {
      if (url === "/auth/me") return perfilPeluquero;
      if (url === "/panel") {
        return {
          generadoEn: new Date().toISOString(),
          citas: null,
          ventas: null,
          caja: null,
          inventario: null,
        };
      }
      return null;
    });

    window.history.replaceState({}, "", "/");

    render(<App />);

    expect(
      await screen.findByRole("heading", { level: 1, name: /Javier/ }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });
});
