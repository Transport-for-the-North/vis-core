import { BaseApp } from "@transport-for-the-north/vis-core/Components";
import { theme } from "./theme";

export default function App() {
  const appName = import.meta.env.VITE_APP_NAME || "showcase";
  const configLoader = () => import.meta.glob("./configs/*/appConfig.js", { eager: false });
  const bandsLoader = () => import.meta.glob("./configs/*/bands.js", { eager: false });

  return (
    <BaseApp
      theme={theme}
      appName={appName}
      configLoader={configLoader}
      bandsLoader={bandsLoader}
      appCssClass="showcase-app"
    />
  );
}
