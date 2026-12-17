import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const PREAMBLE_PATH = "/__react-refresh-preamble.js";
const PREAMBLE_CODE = `import { injectIntoGlobalHook } from "/@react-refresh";
injectIntoGlobalHook(window);
window.$RefreshReg$ = () => {};
window.$RefreshSig$ = () => (type) => type;
`;

/**
 * Solo en desarrollo: @vitejs/plugin-react inyecta un <script> EN LÍNEA (el
 * "preamble" de React Refresh). En http://localhost:8888 Netlify aplica la CSP
 * de netlify.toml (`script-src 'self'`), que bloquea scripts en línea, y la web
 * se quedaba en blanco. Aquí se sirve ese mismo código como archivo propio
 * (/__react-refresh-preamble.js), que sí cumple la CSP. No afecta al build.
 */
function cspSafeReactPreamble(): Plugin {
  return {
    name: "csp-safe-react-preamble",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(PREAMBLE_PATH, (_request, response) => {
        response.setHeader("Content-Type", "text/javascript; charset=utf-8");
        response.setHeader("Cache-Control", "no-store");
        response.end(PREAMBLE_CODE);
      });
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        return html.replace(
          /<script type="module">\s*import \{ injectIntoGlobalHook \} from "\/@react-refresh";[\s\S]*?<\/script>/,
          `<script type="module" src="${PREAMBLE_PATH}"></script>`,
        );
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), cspSafeReactPreamble()],
  server: {
    host: "0.0.0.0",
  },
});
