import 'server-only';
import { getGoogleAccessToken } from './auth';

// Registro de postulaciones en Google Sheets (primera pestaña de la hoja).
// Se escribe con valueInputOption=RAW: Google guarda todo como texto y nunca
// interpreta como fórmula lo que escribió el postulante (=, +, -, @).

const API = 'https://sheets.googleapis.com/v4/spreadsheets';

export const SHEET_HEADERS = [
  'Fecha',
  'Código',
  'Estado',
  'Nombre y apellido',
  'País',
  'Ciudad',
  'Perfil',
  'Correo',
  'WhatsApp',
  'Instagram',
  'TikTok',
  'Facebook',
  'YouTube',
  'Tipo de contenido',
  'Videos',
  'Enlace a más videos',
  'Propuesta',
  'Permiso videos (fecha)',
  'Datos personales (fecha)',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'Carpeta Drive',
  'IP (cifrada)',
] as const;

const COL = {
  fecha: 'A',
  codigo: 'B',
  estado: 'C',
  ip: 'X',
} as const;

function sheetId(): string {
  const id = process.env.ARTESAZON_SHEET_ID;
  if (!id) throw new Error('Falta ARTESAZON_SHEET_ID');
  return id;
}

async function call(path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken();
  const res = await fetch(`${API}/${sheetId()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Sheets falló (${res.status}) ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function getColumn(col: string): Promise<string[]> {
  const data = (await call(`/values/${col}:${col}?majorDimension=COLUMNS`)) as { values?: string[][] };
  return data.values?.[0] ?? [];
}

/** Escribe los títulos si la hoja está vacía. */
async function ensureHeader() {
  const data = (await call('/values/A1:X1')) as { values?: string[][] };
  if (data.values?.[0]?.[0]) return;
  await call('/values/A1:X1?valueInputOption=RAW', {
    method: 'PUT',
    body: JSON.stringify({ values: [SHEET_HEADERS] }),
  });
}

/** Agrega una fila de postulación. */
export async function appendRow(values: string[]) {
  await ensureHeader();
  await call('/values/A1:X1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', {
    method: 'POST',
    body: JSON.stringify({ values: [values] }),
  });
}

/** Devuelve el estado actual de una postulación y su número de fila, o null si no existe. */
export async function findByCode(code: string): Promise<{ row: number; estado: string } | null> {
  const codes = await getColumn(COL.codigo);
  const index = codes.indexOf(code);
  if (index < 1) return null;
  const row = index + 1;
  const data = (await call(`/values/${COL.estado}${row}`)) as { values?: string[][] };
  return { row, estado: data.values?.[0]?.[0] ?? '' };
}

export async function setStatus(row: number, estado: string) {
  await call(`/values/${COL.estado}${row}?valueInputOption=RAW`, {
    method: 'PUT',
    body: JSON.stringify({ values: [[estado]] }),
  });
}

/** Cuenta cuántas postulaciones hizo una IP (cifrada) desde `since`. */
export async function countRecentByIp(ipHash: string, since: Date): Promise<number> {
  const [fechas, ips] = await Promise.all([getColumn(COL.fecha), getColumn(COL.ip)]);
  let count = 0;
  for (let i = 1; i < ips.length; i++) {
    if (ips[i] === ipHash && new Date(fechas[i] ?? 0) >= since) count++;
  }
  return count;
}
