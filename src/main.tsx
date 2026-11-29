import React from "react";
import ReactDOM from "react-dom/client";
import BreatheSafeApp from "./BreatheSafeApp";
import "./index.css";

const rootElement = document.getElementById("root");
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <BreatheSafeApp />
    </React.StrictMode>
  );
}
