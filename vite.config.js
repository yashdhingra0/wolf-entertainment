import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { dispatchEnquiryEmail } from './lib/enquiryMailer.js';

function createEnquiryMiddleware(rootDir, env) {
  return async (req, res, next) => {
    if (req.url !== '/api/enquiry' || req.method !== 'POST') {
      return next();
    }

    try {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');

      // Persist locally during dev/preview unless caught by spam honeypot
      if (!payload.website) {
        const dataDir = path.join(rootDir, 'data');
        await fs.mkdir(dataDir, { recursive: true });
        await fs.appendFile(
          path.join(dataDir, 'enquiries.jsonl'),
          `${JSON.stringify({ timestamp: new Date().toISOString(), ...payload })}\n`,
          'utf8'
        );
      }

      const result = await dispatchEnquiryEmail(payload, env);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ...result, savedLocally: true }));
    } catch (err) {
      res.statusCode = err?.statusCode || 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to process enquiry',
        })
      );
    }
  };
}

export default defineConfig(({ mode }) => {
  const rootDir = process.cwd();
  const env = loadEnv(mode, rootDir, '');

  const enquiryPlugin = {
    name: 'dgr-enquiry-api',
    configureServer(server) {
      server.middlewares.use(createEnquiryMiddleware(rootDir, env));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createEnquiryMiddleware(rootDir, env));
    },
  };

  return {
    server: {
      host: '127.0.0.1',
    },
    plugins: [enquiryPlugin],
  };
});
