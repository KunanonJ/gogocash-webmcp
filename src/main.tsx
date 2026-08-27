import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { CheckoutPage } from "./Checkout";
import { isCheckoutLocation } from "./tracking";
import "./styles.css";

function Root() {
  const [, setHref] = useState(window.location.href);
  useEffect(() => {
    const onChange = () => setHref(window.location.href);
    window.addEventListener("hashchange", onChange);
    window.addEventListener("popstate", onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
      window.removeEventListener("popstate", onChange);
    };
  }, []);
  return isCheckoutLocation(window.location) ? <CheckoutPage /> : <App />;
}

const root = document.getElementById("root");
if (!root) throw new Error("root missing");

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
