import React from "react";
import ReactDOM from "react-dom/client";
import "./robocab.css";
import "leaflet/dist/leaflet.css";
import App from "./App";
import { initializeThemePreference } from "./lib/theme";

initializeThemePreference();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
