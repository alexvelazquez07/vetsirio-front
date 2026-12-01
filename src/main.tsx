import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import "./index.css";
// Aplica la preferencia de modo antes del primer render.
import "./theme/color-mode";

const contenedor = document.getElementById("root");

if (!contenedor) {
  throw new Error('No se encontro el elemento #root en index.html.');
}

createRoot(contenedor).render(
  <StrictMode>
    <App />
  </StrictMode>,
);