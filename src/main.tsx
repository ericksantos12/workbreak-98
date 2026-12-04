import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import MiniTimer from "./components/MiniTimer";

// Leitura direta dos metadados: sem Tauri (`npm run dev`) a tela principal ainda renderiza.
const isMini =
  (window as { __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label?: string } } } })
    .__TAURI_INTERNALS__?.metadata?.currentWindow?.label === "mini";
if (isMini) document.documentElement.classList.add("mini");

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {isMini ? <MiniTimer /> : <App />}
  </React.StrictMode>,
);
