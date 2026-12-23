import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// Utilidades de servidor de la convocatoria: dominios permitidos y códigos firmados.

/** Dominios desde los que el navegador puede subir videos. */
export function allowedOrigins(): string[] {
  const list = ['https://mic.pe', 'https://www.mic.pe'];
  // Vista previa de Vercel: dirección de la rama y del despliegue.
  if (process.env.VERCEL_BRANCH_URL) list.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  if (process.env.VERCEL_URL) list.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.NODE_ENV !== 'production') list.push('http://localhost:3000');
  const extra = process.env.ARTESAZON_ALLOWED_ORIGINS;
  if (extra) list.push(...extra.split(',').map(s => s.trim()).filter(Boolean));
  return list;
}

/** Devuelve el Origin de la petición si está permitido, o null. */
export function checkOrigin(req: Request): string | null {
  const origin = req.headers.get('origin');
  if (!origin) return null;
  return allowedOrigins().includes(origin) ? origin : null;
}

function secret(): string {
  const s = process.env.ARTESAZON_SIGNING_SECRET;
  if (!s || s.length < 32) throw new Error('Falta ARTESAZON_SIGNING_SECRET (mínimo 32 caracteres)');
  return s;
}

/** Firma un objeto y devuelve un código que el navegador guarda sin poder modificarlo. */
export function signPayload(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${mac}`;
}

/** Comprueba la firma de un código y devuelve su contenido, o null si fue alterado o venció. */
export function verifyPayload<T extends { exp: number }>(token: unknown): T | null {
  if (typeof token !== 'string' || token.length > 20_000) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expected = createHmac('sha256', secret()).update(body).digest();
  const given = Buffer.from(mac, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString()) as T;
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

/** IP del visitante según los encabezados de Vercel. */
export function clientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    'desconocida'
  );
}

/** IP cifrada (no reversible) para limitar envíos sin guardar la IP real. */
export function hashIp(ip: string): string {
  return createHash('sha256').update(`${secret()}|${ip}`).digest('hex').slice(0, 24);
}

/**
 * Verifica Cloudflare Turnstile. Es obligatorio en producción.
 * En vista previa, si aún no está configurado, se omite (y queda en el registro).
 */
export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    if (process.env.VERCEL_ENV === 'production') return false;
    console.warn('[arte-sazon] TURNSTILE_SECRET_KEY no configurada: verificación omitida fuera de producción');
    return true;
  }
  if (typeof token !== 'string' || !token || token.length > 4000) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: secretKey, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/** Quita caracteres que no conviene usar en nombres de carpetas y archivos de Drive. */
export function cleanName(value: string, max = 80): string {
  return value
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/:*?"<>|'#%{}^~[\]`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max) || 'sin-nombre';
}
