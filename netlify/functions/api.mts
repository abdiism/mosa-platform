import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import type { Config, Context } from '@netlify/functions';
import type { Express } from 'express';

let appPromise: Promise<Express> | null = null;
let lastEnvSignature = '';

function syncNetlifyEnv(): void {
  const netlifyGlobal = (
    globalThis as unknown as {
      Netlify?: { env?: { toObject?: () => Record<string, string | undefined> } };
    }
  ).Netlify;

  if (!netlifyGlobal?.env?.toObject) {
    return;
  }

  const netlifyVars = netlifyGlobal.env.toObject();
  for (const [key, value] of Object.entries(netlifyVars)) {
    if (typeof value === 'string' && value.length > 0 && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function getAppInstance(): Promise<Express> {
  syncNetlifyEnv();
  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = 'production';
  }
  if (!process.env.NETLIFY) {
    process.env.NETLIFY = 'true';
  }

  const envSig = [
    process.env.URL ?? '',
    process.env.DEPLOY_PRIME_URL ?? '',
    process.env.ALLOWED_ORIGINS ?? '',
    process.env.SESSION_SECRET ?? '',
    process.env.SUPABASE_URL ?? '',
  ].join('|');

  if (!appPromise) {
    appPromise = (async () => {
      const { refreshEnv } = await import('../../backend/src/config/env.ts');
      refreshEnv();
      const { createAppAsync } = await import('../../backend/src/app.ts');
      return createAppAsync({ disableRateLimit: false });
    })();
    lastEnvSignature = envSig;
  } else if (envSig !== lastEnvSignature) {
    const { refreshEnv } = await import('../../backend/src/config/env.ts');
    refreshEnv();
    lastEnvSignature = envSig;
  }

  return appPromise;
}

function toBuffer(chunk: unknown, encoding?: BufferEncoding): Buffer {
  if (Buffer.isBuffer(chunk)) {
    return chunk;
  }
  if (chunk instanceof Uint8Array) {
    return Buffer.from(chunk);
  }
  if (typeof chunk === 'string') {
    return Buffer.from(chunk, encoding ?? 'utf8');
  }
  return Buffer.alloc(0);
}

async function dispatchExpress(
  app: Express,
  webReq: Request,
  context: Context,
): Promise<Response> {
  const url = new URL(webReq.url);
  const method = webReq.method.toUpperCase();
  const bodyBuffer =
    method === 'GET' || method === 'HEAD'
      ? Buffer.alloc(0)
      : Buffer.from(await webReq.arrayBuffer());

  const socket = new Socket();
  const clientIp =
    context.ip ||
    webReq.headers.get('x-nf-client-connection-ip') ||
    webReq.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1';

  Object.defineProperty(socket, 'remoteAddress', {
    value: clientIp,
    configurable: true,
  });

  const req = new IncomingMessage(socket);
  req.method = method;
  req.url = `${url.pathname}${url.search}`;

  const rawHeaders: Record<string, string> = {};
  webReq.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    rawHeaders[lower] = rawHeaders[lower] ? `${rawHeaders[lower]}, ${value}` : value;
  });

  if (!rawHeaders.host) {
    rawHeaders.host = url.host;
  }
  if (!rawHeaders['x-forwarded-proto']) {
    rawHeaders['x-forwarded-proto'] = url.protocol.replace(':', '');
  }
  if (!rawHeaders['x-forwarded-host']) {
    rawHeaders['x-forwarded-host'] = url.host;
  }
  if (bodyBuffer.length > 0 && !rawHeaders['content-length']) {
    rawHeaders['content-length'] = String(bodyBuffer.length);
  }
  req.headers = rawHeaders;

  if (bodyBuffer.length > 0) {
    req.push(bodyBuffer);
  }
  req.push(null);

  return new Promise<Response>((resolve, reject) => {
    const res = new ServerResponse(req);
    const bodyChunks: Buffer[] = [];
    let finalized = false;

    const finalizeResponse = (): void => {
      if (finalized) {
        return;
      }
      finalized = true;

      const status = res.statusCode || 200;
      const responseHeaders = new Headers();
      const nodeHeaders = res.getHeaders();

      for (const [headerName, headerValue] of Object.entries(nodeHeaders)) {
        if (headerValue === undefined) {
          continue;
        }
        if (Array.isArray(headerValue)) {
          for (const entry of headerValue) {
            responseHeaders.append(headerName, String(entry));
          }
        } else {
          responseHeaders.set(headerName, String(headerValue));
        }
      }

      const payload =
        method === 'HEAD' || status === 204 || status === 304
          ? null
          : Buffer.concat(bodyChunks);

      try {
        socket.destroy();
      } catch {
        // Ignore socket cleanup errors.
      }

      resolve(
        new Response(payload, {
          status,
          statusText: res.statusMessage || undefined,
          headers: responseHeaders,
        }),
      );
    };

    (res as unknown as { _implicitHeader: () => void })._implicitHeader = function () {
      if (!this.headersSent) {
        this.writeHead(this.statusCode || 200);
      }
    };

    res.write = ((
      chunk: unknown,
      encodingOrCb?: BufferEncoding | ((error?: Error | null) => void),
      cb?: (error?: Error | null) => void,
    ): boolean => {
      const encoding = typeof encodingOrCb === 'string' ? encodingOrCb : 'utf8';
      const callback = typeof encodingOrCb === 'function' ? encodingOrCb : cb;
      if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
        const buf = toBuffer(chunk, encoding);
        if (buf.length > 0) {
          bodyChunks.push(buf);
        }
      }
      if (typeof callback === 'function') {
        callback(null);
      }
      return true;
    }) as ServerResponse['write'];

    res.end = ((
      chunkOrCb?: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void,
    ): ServerResponse => {
      const encoding = typeof encodingOrCb === 'string' ? encodingOrCb : 'utf8';
      const callback =
        typeof chunkOrCb === 'function'
          ? (chunkOrCb as () => void)
          : typeof encodingOrCb === 'function'
            ? encodingOrCb
            : cb;

      if (chunkOrCb !== undefined && chunkOrCb !== null && typeof chunkOrCb !== 'function') {
        const buf = toBuffer(chunkOrCb, encoding);
        if (buf.length > 0) {
          bodyChunks.push(buf);
        }
      }

      finalizeResponse();
      if (typeof callback === 'function') {
        callback();
      }
      return res;
    }) as ServerResponse['end'];

    res.on('error', (err) => {
      if (!finalized) {
        finalized = true;
        reject(err);
      }
    });

    app(req, res);
  });
}

export default async (req: Request, context: Context): Promise<Response> => {
  try {
    const app = await getAppInstance();
    return await dispatchExpress(app, req, context);
  } catch (error) {
    const safeName = error instanceof Error ? error.name : 'ServerlessInitError';
    console.error(`[mosa-netlify-api] Request dispatch failed (${safeName})`);
    return Response.json(
      {
        ok: false,
        error: {
          code: 'SERVERLESS_UNAVAILABLE',
          message: 'MOSA backend is initializing. Please retry.',
        },
      },
      { status: 500 },
    );
  }
};

export const config: Config = {
  path: '/api/*',
};
