import type { Env } from '../shared/skema.ts';

const TIPE: Record<string, string> = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2' };
type Situs = { fetch(r: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response> };

/** Aset dijawab dari dalam Worker, sisanya diteruskan ke aplikasi. */
export const layani = (situs: Situs, aset: Record<string, ArrayBuffer>): ExportedHandler<Env> => ({
  fetch(r, env, ctx) {
    const jalur = new URL(r.url).pathname;
    if (!Object.hasOwn(aset, jalur)) return situs.fetch(r, env, ctx);
    if (r.method !== 'GET' && r.method !== 'HEAD') return new Response(null, { status: 405 });
    return new Response(r.method === 'HEAD' ? null : aset[jalur], { headers: {
      'Content-Type': TIPE[jalur.split('.').pop()!], 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  },
});
