import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import "./privacy.css";
import { Privacy } from "./Privacy";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element");
}

createRoot(root).render(
  <StrictMode>
    <Privacy />
  </StrictMode>,
);
