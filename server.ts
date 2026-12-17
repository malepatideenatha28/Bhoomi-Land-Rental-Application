import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

import {
  getGeminiFallbackModel,
  getGeminiPrimaryModel,
  isGeminiConfigured,
} from './backend/config/gemini.ts';
import { isSupabaseConfigured } from './backend/config/supabase.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';
import agreementRoutes from './backend/routes/agreementRoutes.ts';
import aiRoutes from './backend/routes/aiRoutes.ts';
import authRoutes from './backend/routes/authRoutes.ts';
import historyRoutes from './backend/routes/historyRoutes.ts';
import listingRoutes from './backend/routes/listingRoutes.ts';
import locationRoutes from './backend/routes/locationRoutes.ts';
import rentalRoutes from './backend/routes/rentalRoutes.ts';
import reviewRoutes from './backend/routes/reviewRoutes.ts';
import { generalApiLimiter } from './backend/middleware/rateLimit.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && args[i + 1]) {
      return args[i + 1];
    }
    if (args[i].startsWith(`${flag}=`)) {
      return args[i].slice(flag.length + 1);
    }
  }
  return undefined;
}

function isHmrDisabled(): boolean {
  return (
    process.env.DISABLE_HMR === 'true' ||
    Boolean(process.env.K_SERVICE) ||
    Boolean(process.env.CONTROL_PLANE_PORT)
  );
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      frameguard: false,
    })
  );

  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true, limit: '4mb' }));

  app.use('/api', generalApiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/locations', locationRoutes);
  app.use('/api/listings', listingRoutes);
  app.use('/api/rentals', rentalRoutes);
  app.use('/api/agreements', agreementRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/history', historyRoutes);
  app.use('/api/admin', adminRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'bhoomi-api',
      supabaseConfigured: isSupabaseConfigured(),
      geminiConfigured: isGeminiConfigured(),
      geminiPrimaryModel: getGeminiPrimaryModel(),
      geminiFallbackModel: getGeminiFallbackModel(),
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);
  const cliPort = Number(readCliArg('--port'));
  const PORT = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.PORT) || 3000;
  const HOST = readCliArg('--host') || '0.0.0.0';
  const isProd = process.env.NODE_ENV === 'production';

  let vite: Awaited<ReturnType<typeof createViteServer>> | null = null;

  if (!isProd) {
    const disableHmr = isHmrDisabled();
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : true,
        ws: disableHmr ? false : { server: httpServer },
        watch: disableHmr ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, HOST, () => {
    console.log(`Bhoomi server running on http://${HOST}:${PORT}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, closing Bhoomi server cleanly...`);
    try {
      if (vite) await vite.close();
    } catch {
      // ignore Vite close errors
    }
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    const msg = reason instanceof Error ? reason.message : String(reason);
    console.warn('[Server] Unhandled promise rejection:', msg.slice(0, 240));
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('Failed to start Bhoomi server:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
