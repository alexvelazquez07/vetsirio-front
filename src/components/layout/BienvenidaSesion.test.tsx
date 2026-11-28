import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderConChakra } from "@/test/utils";

/**
 * La tarjeta lee del store de sesión. Se mockea el hook entero porque montar
 * <ProveedorAuth> obligaría a simular `/auth/me` y el login completo, que no es
 * lo que se está probando acá: la tarjeta sólo necesita los datos del saludo.
 */
const mocks = vi.hoisted(() => ({
  cerrarBienvenida: vi.fn(),
  activa: true,
  usuario: {
    id: 1,
    nombre: "Ana",
    apellido: "Gómez",
    email: "ana@vet.com",
    telefono: null,
    fotoUrl: null,
    especialidad: null,
    colorAgenda: null,
    diasTrabajo: [],
    debeCambiarPassword: false,
    ultimoAcceso: null,
    rol: { id: 1, nombre: "admin", descripcion: null },
  },
  veterinaria: {
    id: 1,
    ruc: "80012345-6",
    razonSocial: "Vet Sirio S.A.",
    nombreComercial: "Vet Sirio",
    email: "hola@vetsirio.com",
    telefono: null,
    whatsapp: null,
    direccion: null,
    ciudad: null,
    departamento: null,
    logoUrl: null,
    colorPrimario: "#0D9E87",
    moneda: "PYG",
    plan: "trial",
    maxUsuarios: 5,
    timbradoNro: null,
    puntoVenta: "001",
    establecimiento: "001",
  },
  estadoSuscripcion: {
    plan: "trial",
    enTrial: true,
    expirado: false,
    suspendida: false,
    diasRestantes: 5,
    horasRestantes: 120,
    venceEn: null,
    enZonaDeAviso: false,
    motivoBloqueo: null,
    codigoBloqueo: null,
  },
}));

vi.mock("@/features/auth/auth.store", () => ({
  useAuth: () => ({
    bienvenida: mocks.activa,
    usuario: mocks.activa ? mocks.usuario : null,
    veterinaria: mocks.activa ? mocks.veterinaria : null,
    estadoSuscripcion: mocks.activa ? mocks.estadoSuscripcion : null,
    cerrarBienvenida: mocks.cerrarBienvenida,
  }),
}));

import { BienvenidaSesion } from "./BienvenidaSesion";

beforeEach(() => {
  mocks.cerrarBienvenida.mockClear();
  mocks.activa = true;
});

describe("BienvenidaSesion", () => {
  it("saluda con el nombre y la veterinaria de la sesión", () => {
    renderConChakra(<BienvenidaSesion />);

    expect(
      screen.getByRole("heading", { name: "¡Hola, Ana!" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Qué bueno verte en/)).toBeInTheDocument();
    expect(screen.getByText("Vet Sirio")).toBeInTheDocument();
    expect(screen.getByText("admin")).toBeInTheDocument();
  });

  it("avisa cuánto queda de la prueba", () => {
    renderConChakra(<BienvenidaSesion />);

    expect(screen.getByText(/quedan 5 días/)).toBeInTheDocument();
  });

  it("cierra al hacer clic en Empezar", async () => {
    const usuario = userEvent.setup();
    renderConChakra(<BienvenidaSesion />);

    await usuario.click(screen.getByRole("button", { name: "Empezar" }));

    await waitFor(() => expect(mocks.cerrarBienvenida).toHaveBeenCalledTimes(1));
  });

  it("cierra con la tecla Escape", async () => {
    renderConChakra(<BienvenidaSesion />);

    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => expect(mocks.cerrarBienvenida).toHaveBeenCalledTimes(1));
  });

  it("no dibuja nada si no hay saludo pendiente", () => {
    mocks.activa = false;
    renderConChakra(<BienvenidaSesion />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
