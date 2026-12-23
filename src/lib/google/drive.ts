import 'server-only';
import { getGoogleAccessToken } from './auth';

// Funciones mínimas de la API de Google Drive v3 para la convocatoria.
// La carpeta de destino está en una unidad compartida: todas las llamadas llevan
// supportsAllDrives=true.

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

async function authHeaders(extra: Record<string, string> = {}) {
  const token = await getGoogleAccessToken();
  return { Authorization: `Bearer ${token}`, ...extra };
}

async function driveError(res: Response, what: string): Promise<Error> {
  let detail = '';
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    detail = data.error?.message ?? '';
  } catch {
    /* sin cuerpo */
  }
  return new Error(`Drive: ${what} falló (${res.status}) ${detail}`.trim());
}

export interface DriveFile {
  id: string;
  name: string;
  size?: string;
  mimeType: string;
  parents?: string[];
}

/** Crea una carpeta dentro de `parentId` y devuelve su id. */
export async function createFolder(name: string, parentId: string): Promise<string> {
  const res = await fetch(`${API}/files?supportsAllDrives=true&fields=id`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [parentId] }),
  });
  if (!res.ok) throw await driveError(res, 'crear carpeta');
  const data = (await res.json()) as { id: string };
  return data.id;
}

/**
 * Abre una sesión de subida reanudable y devuelve su dirección.
 * Se envía el `Origin` de la web para que Google acepte las partes que manda el navegador.
 */
export async function createResumableSession(opts: {
  name: string;
  mimeType: string;
  size: number;
  parentId: string;
  origin: string;
}): Promise<string> {
  const res = await fetch(`${UPLOAD_API}/files?uploadType=resumable&supportsAllDrives=true`, {
    method: 'POST',
    headers: await authHeaders({
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': opts.mimeType,
      'X-Upload-Content-Length': String(opts.size),
      Origin: opts.origin,
    }),
    body: JSON.stringify({ name: opts.name, parents: [opts.parentId] }),
  });
  if (!res.ok) throw await driveError(res, 'abrir sesión de subida');
  const location = res.headers.get('location');
  if (!location) throw new Error('Drive: la sesión de subida no devolvió dirección');
  return location;
}

/**
 * Pregunta a Google cuántos bytes de una sesión ya llegaron.
 * Devuelve `complete` si el archivo terminó de subirse.
 */
export async function getResumableStatus(
  sessionUrl: string,
  totalBytes: number,
): Promise<{ complete: boolean; received: number; fileId?: string }> {
  const res = await fetch(sessionUrl, {
    method: 'PUT',
    headers: { 'Content-Range': `bytes */${totalBytes}`, 'Content-Length': '0' },
  });
  if (res.status === 200 || res.status === 201) {
    const data = (await res.json()) as { id?: string };
    return { complete: true, received: totalBytes, fileId: data.id };
  }
  if (res.status === 308) {
    const range = res.headers.get('range'); // "bytes=0-12345"
    const end = range ? Number(range.split('-')[1]) : -1;
    return { complete: false, received: end + 1 };
  }
  throw await driveError(res, 'consultar sesión de subida');
}

/** Lista los archivos (no carpetas) que hay dentro de una carpeta. */
export async function listFiles(folderId: string): Promise<DriveFile[]> {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false and mimeType != '${FOLDER_MIME}'`);
  const res = await fetch(
    `${API}/files?q=${q}&fields=files(id,name,size,mimeType,parents)&pageSize=50` +
      '&supportsAllDrives=true&includeItemsFromAllDrives=true',
    { headers: await authHeaders() },
  );
  if (!res.ok) throw await driveError(res, 'listar archivos');
  const data = (await res.json()) as { files: DriveFile[] };
  return data.files;
}

/** Enlace para abrir una carpeta en Drive (solo para el equipo de MIC, nunca al público). */
export function folderUrl(folderId: string): string {
  return `https://drive.google.com/drive/folders/${folderId}`;
}
