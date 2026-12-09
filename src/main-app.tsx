import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { DEMO_MODE } from "./demo/demoMode";
import "./styles/index.css";

async function start() {
  if (DEMO_MODE) {
    const { installDemo } = await import("./demo/installDemo");
    installDemo();
  }
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
}

void start();
