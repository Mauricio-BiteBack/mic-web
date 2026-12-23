import { NextResponse } from 'next/server';
import { listFiles } from '@/lib/google/drive';
import { findByCode, setStatus } from '@/lib/google/sheets';
import { verifyPayload } from '@/lib/arte-sazon/server';
import { sendFailureAlert, sendPostulacionEmail, type PostulacionResumen } from '@/lib/arte-sazon/notify';

export const maxDuration = 30;

interface FinalPayload {
  folderId: string;
  resumen: PostulacionResumen;
  exp: number;
}

// Comprueba en Drive que todos los videos llegaron completos.
// Recién entonces marca la postulación como "Nueva" y avisa a sales@mic.pe.
// Si se llama dos veces, no duplica nada.

export async function POST(req: Request) {
  let body: { token?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const data = verifyPayload<FinalPayload>(body.token);
  if (!data) return NextResponse.json({ ok: false, error: 'token' }, { status: 403 });
  const { folderId, resumen } = data;

  try {
    const found = await findByCode(resumen.codigo);
    if (!found) throw new Error(`No se encontró la fila ${resumen.codigo} en la hoja`);
    if (found.estado !== 'Subida incompleta') {
      return NextResponse.json({ ok: true, code: resumen.codigo });
    }

    const inDrive = await listFiles(folderId);
    const missing = resumen.videos.filter(
      v => !inDrive.some(f => f.name === v.name && Number(f.size) === v.size),
    );
    if (missing.length > 0) {
      return NextResponse.json(
        { ok: false, error: 'incomplete', missing: missing.map(m => m.name) },
        { status: 409 },
      );
    }

    await setStatus(found.row, 'Nueva');
    try {
      await sendPostulacionEmail(resumen);
    } catch (err) {
      console.error('[arte-sazon/finalizar] correo', err);
      await setStatus(found.row, 'Nueva (falló el correo)');
    }
    return NextResponse.json({ ok: true, code: resumen.codigo });
  } catch (err) {
    console.error('[arte-sazon/finalizar]', err);
    await sendFailureAlert('finalizar postulación', String(err), {
      nombre: resumen.nombre,
      email: resumen.email,
    });
    return NextResponse.json({ ok: false, error: 'server' }, { status: 502 });
  }
}
