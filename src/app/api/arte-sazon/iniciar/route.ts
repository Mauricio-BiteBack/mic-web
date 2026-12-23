import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { createFolder, createResumableSession, folderUrl } from '@/lib/google/drive';
import { appendRow, countRecentByIp } from '@/lib/google/sheets';
import {
  checkOrigin,
  cleanName,
  clientIp,
  hashIp,
  signPayload,
  verifyTurnstile,
} from '@/lib/arte-sazon/server';
import { sendFailureAlert, type PostulacionResumen } from '@/lib/arte-sazon/notify';
import { ARTESAZON_SOCIALS, videoMimeFromName } from '@/lib/arte-sazon/config';
import {
  validateFields,
  validateFiles,
  type FileInfo,
  type PostulaFields,
} from '@/lib/arte-sazon/validation';

export const maxDuration = 60;

// Límite de postulaciones por IP.
const MAX_PER_HOUR = 5;
const memory = new Map<string, { count: number; resetAt: number }>();

function tooManyInMemory(ip: string): boolean {
  const now = Date.now();
  const entry = memory.get(ip);
  if (!entry || now > entry.resetAt) {
    memory.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_HOUR;
}

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

/** Lee el cuerpo y lo convierte en datos con tipos seguros (sin confiar en el navegador). */
function parseFields(raw: Record<string, unknown>): PostulaFields {
  const redes = (raw.redes ?? {}) as Record<string, unknown>;
  return {
    nombre: str(raw.nombre, 200),
    pais: str(raw.pais, 60),
    ciudad: str(raw.ciudad, 120),
    perfil: str(raw.perfil, 60),
    email: str(raw.email, 250),
    whatsapp: str(raw.whatsapp, 40),
    redes: {
      instagram: str(redes.instagram, 250),
      tiktok: str(redes.tiktok, 250),
      facebook: str(redes.facebook, 250),
      youtube: str(redes.youtube, 250),
    },
    tipos: Array.isArray(raw.tipos) ? raw.tipos.slice(0, 10).map(t => str(t, 60)) : [],
    enlace: str(raw.enlace, 600),
    propuesta: str(raw.propuesta, 2000),
    permisoVideos: raw.permisoVideos === true,
    datosPersonales: raw.datosPersonales === true,
  };
}

function parseFiles(raw: unknown): FileInfo[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 10).map(f => {
    const o = (f ?? {}) as Record<string, unknown>;
    return { name: str(o.name, 300), size: Number(o.size), type: str(o.type, 100) };
  });
}

function limaDate(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' }); // AAAA-MM-DD
}

export async function POST(req: Request) {
  const origin = checkOrigin(req);
  if (!origin) return NextResponse.json({ ok: false, error: 'origin' }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  }

  // Campo trampa y tiempo mínimo de llenado: si fallan, es un bot.
  if (body._hp || typeof body._t !== 'number' || body._t < 4000) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  }

  const ip = clientIp(req);
  if (!(await verifyTurnstile(body.turnstile, ip))) {
    return NextResponse.json({ ok: false, error: 'captcha' }, { status: 400 });
  }

  const fields = parseFields((body.fields ?? {}) as Record<string, unknown>);
  const files = parseFiles(body.files);
  const errors = validateFields(fields);
  const filesError = validateFiles(files);
  if (Object.keys(errors).length > 0 || filesError) {
    return NextResponse.json(
      { ok: false, error: 'validation', fields: errors, videos: filesError ?? undefined },
      { status: 400 },
    );
  }

  // Solo cuentan los envíos válidos: corregir un error no gasta intentos.
  if (tooManyInMemory(ip)) {
    return NextResponse.json({ ok: false, error: 'rate' }, { status: 429 });
  }

  const parent = process.env.ARTESAZON_DRIVE_FOLDER_ID;
  if (!parent) {
    await sendFailureAlert('configuración', 'Falta ARTESAZON_DRIVE_FOLDER_ID');
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 });
  }

  const utmRaw = (body.utm ?? {}) as Record<string, unknown>;
  const utm = {
    source: str(utmRaw.source, 80),
    medium: str(utmRaw.medium, 80),
    campaign: str(utmRaw.campaign, 80),
  };

  const ipHash = hashIp(ip);
  const now = new Date();
  const code = randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  const nombre = fields.nombre.trim();

  try {
    if ((await countRecentByIp(ipHash, new Date(now.getTime() - 60 * 60 * 1000))) >= MAX_PER_HOUR) {
      return NextResponse.json({ ok: false, error: 'rate' }, { status: 429 });
    }

    const folderName = `${limaDate(now)} - ${cleanName(fields.pais, 30)} - ${cleanName(nombre, 60)} - ${code}`;
    const folderId = await createFolder(folderName, parent);
    const carpeta = folderUrl(folderId);

    // Nombre final de cada video en Drive: "1 - nombre.mp4" (evita repetidos).
    const driveFiles = files.map((f, i) => ({
      name: `${i + 1} - ${cleanName(f.name, 120)}`,
      size: f.size,
      mime: videoMimeFromName(f.name)!,
    }));

    const redes = ARTESAZON_SOCIALS.map(s => ({ label: s.label, value: fields.redes[s.key].trim() })).filter(
      r => r.value,
    );
    const iso = now.toISOString();

    await appendRow([
      iso,
      code,
      'Subida incompleta',
      nombre,
      fields.pais,
      fields.ciudad.trim(),
      fields.perfil,
      fields.email.trim(),
      fields.whatsapp.trim(),
      fields.redes.instagram.trim(),
      fields.redes.tiktok.trim(),
      fields.redes.facebook.trim(),
      fields.redes.youtube.trim(),
      fields.tipos.join(', '),
      driveFiles.map(f => `${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`).join(' | '),
      fields.enlace.trim(),
      fields.propuesta.trim(),
      iso,
      iso,
      utm.source,
      utm.medium,
      utm.campaign,
      carpeta,
      ipHash,
    ]);

    const exp = Date.now() + 24 * 60 * 60 * 1000;
    const uploads = [];
    for (const f of driveFiles) {
      const uploadUrl = await createResumableSession({
        name: f.name,
        mimeType: f.mime,
        size: f.size,
        parentId: folderId,
        origin,
      });
      uploads.push({ uploadUrl, statusToken: signPayload({ u: uploadUrl, s: f.size, exp }) });
    }

    const resumen: PostulacionResumen = {
      codigo: code,
      nombre,
      pais: fields.pais,
      ciudad: fields.ciudad.trim(),
      perfil: fields.perfil,
      email: fields.email.trim(),
      whatsapp: fields.whatsapp.trim(),
      redes,
      tipos: fields.tipos,
      enlace: fields.enlace.trim(),
      propuesta: fields.propuesta.trim(),
      videos: driveFiles.map(f => ({ name: f.name, size: f.size })),
      utm: [utm.source, utm.medium, utm.campaign].filter(Boolean).join(' / '),
      carpeta,
    };

    return NextResponse.json({
      ok: true,
      code,
      uploads,
      token: signPayload({ folderId, resumen, exp }),
    });
  } catch (err) {
    console.error('[arte-sazon/iniciar]', err);
    await sendFailureAlert('iniciar postulación', String(err), { nombre, email: fields.email });
    return NextResponse.json({ ok: false, error: 'server' }, { status: 502 });
  }
}
