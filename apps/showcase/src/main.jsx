import {
  setApiBaseDomain,
  setApiBaseDomainDev,
  setAppName,
  setMapApiToken,
  setProdOrDev,
} from "@transport-for-the-north/vis-core";
import { api } from "@transport-for-the-north/vis-core/services";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { patchApiFallbacks } from "./patchApiFallbacks";

const mapApiToken = import.meta.env.VITE_APP_MAP_API_TOKEN ?? import.meta.env.VITE_MAP_API_TOKEN;
const prodOrDev = import.meta.env.VITE_PROD_OR_DEV ?? "development";
const apiBaseDomain = import.meta.env.VITE_API_BASE_DOMAIN ?? "";
const apiBaseDomainDev = import.meta.env.VITE_API_BASE_DOMAIN_DEV ?? apiBaseDomain;
const appName = import.meta.env.VITE_APP_NAME ?? "showcase";
const appTitle = import.meta.env.VITE_APP_TITLE ?? "vis-core Local Showcase";

if (typeof document !== "undefined") {
  document.title = appTitle;
}

setAppName(appName);
setMapApiToken(mapApiToken);
setProdOrDev(prodOrDev);
setApiBaseDomain(apiBaseDomain);
setApiBaseDomainDev(apiBaseDomainDev);

patchApiFallbacks(api);

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <StrictMode>
      <App />
    </StrictMode>
  </BrowserRouter>
);
