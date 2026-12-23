import { NextResponse } from 'next/server';
import { getResumableStatus } from '@/lib/google/drive';
import { verifyPayload } from '@/lib/arte-sazon/server';

// Consulta cuántos bytes de una subida ya llegaron a Google.
// Solo acepta sesiones firmadas por este servidor.

interface StatusPayload {
  u: string; // dirección de la sesión
  s: number; // peso total del archivo
  exp: number;
}

const UPLOAD_PREFIX = 'https://www.googleapis.com/upload/drive/v3/';

export async function POST(req: Request) {
  let body: { token?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const data = verifyPayload<StatusPayload>(body.token);
  if (!data || !data.u.startsWith(UPLOAD_PREFIX)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  try {
    const status = await getResumableStatus(data.u, data.s);
    return NextResponse.json({ complete: status.complete, received: status.received });
  } catch (err) {
    console.error('[arte-sazon/estado]', err);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
