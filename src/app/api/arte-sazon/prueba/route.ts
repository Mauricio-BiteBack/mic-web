import { NextResponse } from 'next/server';
import { createFolder, createResumableSession } from '@/lib/google/drive';
import { checkOrigin, cleanName, signPayload } from '@/lib/arte-sazon/server';
import { ARTESAZON_UPLOAD, videoMimeFromName } from '@/lib/arte-sazon/config';

// TEMPORAL: prueba técnica de subida a Drive. Se borra antes de publicar.
// No funciona en producción y exige la clave ARTESAZON_TEST_KEY.

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV === 'production') {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const origin = checkOrigin(req);
  if (!origin) return NextResponse.json({ ok: false, error: 'origen' }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as {
    key?: string;
    name?: string;
    size?: number;
  };
  const testKey = process.env.ARTESAZON_TEST_KEY;
  if (!testKey || body.key !== testKey) {
    return NextResponse.json({ ok: false, error: 'clave' }, { status: 403 });
  }
  const mime = typeof body.name === 'string' ? videoMimeFromName(body.name) : null;
  const size = Number(body.size);
  if (!mime || !Number.isInteger(size) || size <= 0 || size > ARTESAZON_UPLOAD.maxFileBytes) {
    return NextResponse.json({ ok: false, error: 'archivo' }, { status: 400 });
  }

  const parent = process.env.ARTESAZON_DRIVE_FOLDER_ID;
  if (!parent) return NextResponse.json({ ok: false, error: 'config' }, { status: 500 });

  try {
    const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const folderId = await createFolder(`PRUEBA - ${stamp}`, parent);
    const uploadUrl = await createResumableSession({
      name: cleanName(body.name!, 120),
      mimeType: mime,
      size,
      parentId: folderId,
      origin,
    });
    const exp = Date.now() + 24 * 60 * 60 * 1000;
    return NextResponse.json({
      ok: true,
      uploadUrl,
      statusToken: signPayload({ u: uploadUrl, s: size, exp }),
      folderToken: signPayload({ f: folderId, exp }),
    });
  } catch (err) {
    console.error('[arte-sazon/prueba]', err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 502 });
  }
}
