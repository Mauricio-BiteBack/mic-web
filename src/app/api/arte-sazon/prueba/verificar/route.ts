import { NextResponse } from 'next/server';
import { listFiles } from '@/lib/google/drive';
import { verifyPayload } from '@/lib/arte-sazon/server';

// TEMPORAL: confirma en Drive que el video de prueba llegó completo.

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV === 'production') {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const body = (await req.json().catch(() => ({}))) as { folderToken?: unknown };
  const data = verifyPayload<{ f: string; exp: number }>(body.folderToken);
  if (!data) return NextResponse.json({ ok: false }, { status: 403 });
  try {
    const files = await listFiles(data.f);
    return NextResponse.json({
      ok: true,
      files: files.map(f => ({ name: f.name, size: Number(f.size ?? 0), mimeType: f.mimeType })),
    });
  } catch (err) {
    console.error('[arte-sazon/prueba/verificar]', err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 502 });
  }
}
