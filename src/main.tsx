import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { CheckoutPage } from "./Checkout";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("root missing");

const isCheckout = window.location.pathname.replace(/\/$/, "") === "/merchant-checkout";

createRoot(root).render(
  <StrictMode>
    {isCheckout ? <CheckoutPage /> : <App />}
  </StrictMode>,
);
