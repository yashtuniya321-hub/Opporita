import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localApiMiddlewarePlugin(): Plugin {
  return {
    name: 'pathbridge-local-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (!process.env[k]) process.env[k] = v;
      }

      const routeMap: Record<string, string> = {
        '/api/health': '/api/health.ts',
        '/api/ai/scan': '/api/ai/scan.ts',
        '/api/ai/roadmap': '/api/ai/roadmap.ts',
        '/api/ai/chat': '/api/ai/chat.ts',
        '/api/ai/resume': '/api/ai/resume.ts',
        '/api/admin/action': '/api/admin/action.ts',
      };

      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = req.url?.split('?')[0] ?? '';
        const modulePath = routeMap[cleanUrl];
        if (!modulePath) return next();

        try {
          let rawBody = '';
          await new Promise<void>((resolve) => {
            req.on('data', (chunk) => {
              rawBody += chunk;
            });
            req.on('end', () => resolve());
          });

          let parsedBody: unknown = undefined;
          if (rawBody) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = rawBody;
            }
          }

          const mod = await server.ssrLoadModule(modulePath);
          const handler = mod.default;

          let statusCode = 200;
          const apiRes = {
            setHeader(name: string, value: string) {
              res.setHeader(name, value);
            },
            status(code: number) {
              statusCode = code;
              return apiRes;
            },
            json(payload: unknown) {
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
            },
          };

          await handler(
            {
              method: req.method,
              headers: req.headers,
              body: parsedBody,
              url: req.url,
            },
            apiRes
          );
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Internal dev API error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), localApiMiddlewarePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
