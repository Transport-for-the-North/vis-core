import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

const visCoreSrc = path.resolve(__dirname, "../../packages/vis-core/src");

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: false,
  },
  resolve: {
    alias: [
      { find: /^@transport-for-the-north\/vis-core$/, replacement: path.resolve(visCoreSrc, "index.tsx") },
      { find: /^@transport-for-the-north\/vis-core\/Components$/, replacement: path.resolve(visCoreSrc, "Components/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/contexts$/, replacement: path.resolve(visCoreSrc, "contexts/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/hocs$/, replacement: path.resolve(visCoreSrc, "hocs/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/hooks$/, replacement: path.resolve(visCoreSrc, "hooks/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/layouts$/, replacement: path.resolve(visCoreSrc, "layouts/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/reducers$/, replacement: path.resolve(visCoreSrc, "reducers/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/services$/, replacement: path.resolve(visCoreSrc, "services/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/utils$/, replacement: path.resolve(visCoreSrc, "utils/index.js") },
      { find: /^@transport-for-the-north\/vis-core\/enums$/, replacement: path.resolve(visCoreSrc, "enums/index.js") },
      { find: "Components", replacement: path.resolve(visCoreSrc, "Components") },
      { find: "contexts", replacement: path.resolve(visCoreSrc, "contexts") },
      { find: "hooks", replacement: path.resolve(visCoreSrc, "hooks") },
      { find: "services", replacement: path.resolve(visCoreSrc, "services") },
      { find: "hocs", replacement: path.resolve(visCoreSrc, "hocs") },
      { find: "layouts", replacement: path.resolve(visCoreSrc, "layouts") },
      { find: "reducers", replacement: path.resolve(visCoreSrc, "reducers") },
      { find: "utils", replacement: path.resolve(visCoreSrc, "utils") },
      { find: "defaults", replacement: path.resolve(visCoreSrc, "defaults.js") },
      { find: "enums", replacement: path.resolve(visCoreSrc, "enums") },
      { find: "react/jsx-runtime", replacement: path.resolve(__dirname, "node_modules/react/jsx-runtime.js") },
      { find: "react/jsx-dev-runtime", replacement: path.resolve(__dirname, "node_modules/react/jsx-dev-runtime.js") },
      { find: /^react$/, replacement: path.resolve(__dirname, "node_modules/react/index.js") },
      { find: /^react-dom$/, replacement: path.resolve(__dirname, "node_modules/react-dom/index.js") },
      { find: /^styled-components$/, replacement: path.resolve(__dirname, "node_modules/styled-components/dist/styled-components.browser.esm.js") },
    ],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "styled-components"],
  },
});
