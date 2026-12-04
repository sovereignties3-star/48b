import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { app } from './src/server/app';
import { attachIMessageWebSocketServer } from './api/imessage-ai-api';

const PORT = 3000;

async function startServer() {
  console.log('[STARTUP] Initializing server...');
  try {
    // Guarantee ANY unmatched API, signature, or JSON request ALWAYS returns JSON and NEVER falls through to Vite SPA index.html

    // Intercept any JSON client requests before Vite middleware to prevent HTML returns
    app.use((req, res, next) => {
      const acceptHeader = req.headers['accept'] || '';
      const contentTypeHeader = req.headers['content-type'] || '';
      const isApiPath = req.path.startsWith('/api') || 
                        req.path.startsWith('/github') || 
                        req.path.startsWith('/intuit') || 
                        req.path.startsWith('/citi') || 
                        req.path.startsWith('/mcp') ||
                        req.path.startsWith('/imessage') ||
                        req.path.startsWith('/v1');
      const isJsonRequest = isApiPath || acceptHeader.includes('application/json') || contentTypeHeader.includes('application/json');

      if (isJsonRequest && !req.path.includes('.') && !req.path.startsWith('/@') && !req.path.startsWith('/src')) {
        return res.status(404).json({
          error: `API endpoint not found: ${req.method} ${req.originalUrl || req.url}`,
          path: req.originalUrl || req.url,
          method: req.method,
          status: 404,
          suggestion: 'No backend router matched this API request.',
        });
      }
      next();
    });

    // Vite middleware for development
    if (process.env.NODE_ENV !== 'production') {
      console.log('[STARTUP] Creating Vite dev server...');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('[STARTUP] Vite dev server mounted.');
    } else {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    const httpServer = http.createServer(app);
    attachIMessageWebSocketServer(httpServer);

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`[STARTUP] Kronos Server & iMessage WebSocket Mesh listening on http://0.0.0.0:${PORT}`);
    });

    httpServer.on('error', (err: any) => {
      console.error(`[STARTUP] Server error on port ${PORT}:`, err);
    });
  } catch (err: any) {
    console.error('[STARTUP ERROR]:', err);
  }
}

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer();
