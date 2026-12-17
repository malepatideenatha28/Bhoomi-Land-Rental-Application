import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function isHmrDisabledEnv(): boolean {
  return (
    process.env.DISABLE_HMR === 'true' ||
    Boolean(process.env.K_SERVICE) ||
    Boolean(process.env.CONTROL_PLANE_PORT)
  );
}

export default defineConfig(() => {
  const disableHmr = isHmrDisabledEnv();

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      {
        name: 'disable-preview-hmr-websocket',
        apply: 'serve',
        enforce: 'post',
        transform(code: string, id: string): string | null {
          if (!disableHmr) {
            return null;
          }
          const cleanId = id.split('?')[0].replace(/\\/g, '/');
          if (
            cleanId !== '/@vite/client' &&
            !cleanId.endsWith('/vite/dist/client/client.mjs') &&
            !cleanId.endsWith('/vite/dist/client/bundledDevClient.mjs')
          ) {
            return null;
          }
          const next = code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket connection disabled in preview environment */'
            )
            .replace(
              'setupForwardConsoleHandler(transport, forwardConsole);',
              '/* Console forwarding disabled in preview environment */'
            );
          return next === code ? null : next;
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // Disable HMR, WebSocket server (Vite 8 server.ws), and file watching in
      // managed preview environments where the reverse proxy does not expose
      // Vite's standalone HMR port, while keeping normal local dev HMR active.
      hmr: disableHmr ? false : true,
      ws: disableHmr ? (false as const) : undefined,
      watch: disableHmr ? null : {},
    },
  };
});
