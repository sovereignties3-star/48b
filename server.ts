import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';

async function startServer() {
  console.log('[STARTUP] Initializing Kronos server...');

  // Register tsx ESM API so `node server.ts` (including Render production)
  // resolves extensionless TypeScript and `.js` -> `.ts` imports cleanly.
  try {
    const { register } = await import('tsx/esm/api');
    register();
  } catch {
    // Already registered when launched directly via `tsx server.ts`
  }

  await import('dotenv/config').catch(() => {});

  const [{ app }, { attachIMessageWebSocketServer }, expressMod] = await Promise.all([
    import('./src/server/app.ts'),
    import('./api/imessage-ai-api.ts'),
    import('express'),
  ]);

  const express = expressMod.default;

  // Health probe for Render, Cloud Run, and platform readiness checks
  app.get('/api/health', async (_req, res) => {
    let dbStatus = 'not_configured';
    try {
      if (process.env['SQL_HOST']) {
        const { createPool } = await import('./src/db/index.ts');
        const pool = createPool();
        const result = await pool.query('SELECT NOW()');
        dbStatus = `connected (${result.rows[0]?.now || 'ok'})`;
      }
    } catch (err: any) {
      dbStatus = `degraded (${err.message})`;
    }
    res.json({
      status: 'healthy',
      service: 'kronos-apex-financial-os',
      dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (isProduction && fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
        return next();
      }
      res.sendFile(distIndex);
    });
    console.log('[STARTUP] Production static dist/ serving mounted.');
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[STARTUP] Vite dev server mounted.');
  }

  const httpServer = http.createServer(app);
  attachIMessageWebSocketServer(httpServer);

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`[STARTUP] Kronos Server listening on http://0.0.0.0:${port}`);
    console.log('[STARTUP] Kronos routers & middleware ready.');
  });
}

startServer().catch((err) => {
  console.error('[STARTUP ERROR]', err);
  process.exit(1);
});
