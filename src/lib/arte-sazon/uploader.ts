// Subida reanudable desde el navegador directo a Google Drive.
// El servidor abre la sesión; aquí se envía el video en partes con Content-Range.
// Si se corta la conexión, se consulta cuántos bytes llegaron y se continúa desde ahí.

import { ARTESAZON_UPLOAD } from './config';

export type UploadEvent =
  | { type: 'progress'; sent: number; total: number }
  | { type: 'retrying'; attempt: number }
  | { type: 'resumed'; from: number };

export interface UploadTarget {
  /** Dirección de la sesión de subida que devolvió el servidor. */
  uploadUrl: string;
  /** Código firmado que permite al servidor consultar el estado de esta sesión. */
  statusToken: string;
}

interface PutResult {
  status: number;
  range: string | null;
  body: string;
}

function put(
  url: string,
  body: Blob | null,
  contentRange: string,
  onSent?: (loaded: number) => void,
  signal?: AbortSignal,
): Promise<PutResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Range', contentRange);
    if (onSent) xhr.upload.onprogress = e => onSent(e.loaded);
    xhr.onload = () =>
      resolve({ status: xhr.status, range: xhr.getResponseHeader('Range'), body: xhr.responseText });
    xhr.onerror = () => reject(new Error('network'));
    xhr.ontimeout = () => reject(new Error('network'));
    xhr.onabort = () => reject(new DOMException('Abortado', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}

function rangeEnd(range: string | null): number | null {
  if (!range) return null;
  const m = /bytes=0-(\d+)/.exec(range);
  return m ? Number(m[1]) : null;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new DOMException('Abortado', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function waitOnline(signal?: AbortSignal) {
  if (typeof navigator === 'undefined' || navigator.onLine) return;
  await new Promise<void>((resolve, reject) => {
    const done = () => {
      window.removeEventListener('online', done);
      resolve();
    };
    window.addEventListener('online', done);
    signal?.addEventListener('abort', () => reject(new DOMException('Abortado', 'AbortError')), { once: true });
  });
}

/** Pregunta al servidor cuántos bytes ya recibió Google (sirve aunque el navegador no pueda leer la respuesta). */
async function askServer(statusUrl: string, statusToken: string): Promise<{ complete: boolean; received: number }> {
  const res = await fetch(statusUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: statusToken }),
  });
  if (!res.ok) throw new Error(`status-${res.status}`);
  return res.json();
}

/**
 * Sube un archivo a una sesión reanudable de Drive.
 * Llama a `onEvent` con el avance y resuelve cuando Google confirma el archivo completo.
 */
export async function uploadResumable(
  file: File,
  target: UploadTarget,
  statusUrl: string,
  onEvent: (e: UploadEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const total = file.size;
  const chunk = ARTESAZON_UPLOAD.chunkBytes;
  let offset = 0;
  let failures = 0;

  while (offset < total) {
    const end = Math.min(offset + chunk, total);
    const piece = file.slice(offset, end);
    try {
      const res = await put(
        target.uploadUrl,
        piece,
        `bytes ${offset}-${end - 1}/${total}`,
        loaded => onEvent({ type: 'progress', sent: offset + loaded, total }),
        signal,
      );

      if (res.status === 200 || res.status === 201) {
        onEvent({ type: 'progress', sent: total, total });
        return;
      }
      if (res.status === 308) {
        const last = rangeEnd(res.range);
        if (last !== null) {
          offset = last + 1;
        } else {
          // El navegador no pudo leer el encabezado Range: se consulta al servidor.
          const s = await askServer(statusUrl, target.statusToken);
          if (s.complete) return;
          offset = s.received;
        }
        failures = 0;
        onEvent({ type: 'progress', sent: offset, total });
        continue;
      }
      if (res.status === 404 || res.status === 410) {
        throw new Error('session-expired');
      }
      throw new Error('network'); // 5xx u otro estado temporal: se reintenta
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      if (err instanceof Error && err.message === 'session-expired') throw err;

      failures += 1;
      if (failures > ARTESAZON_UPLOAD.maxRetries) throw new Error('upload-failed');
      onEvent({ type: 'retrying', attempt: failures });
      await waitOnline(signal);
      await wait(Math.min(1000 * 2 ** (failures - 1), 30_000), signal);

      try {
        const s = await askServer(statusUrl, target.statusToken);
        if (s.complete) {
          onEvent({ type: 'progress', sent: total, total });
          return;
        }
        offset = s.received;
        onEvent({ type: 'resumed', from: offset });
      } catch {
        // Si tampoco se pudo consultar, se reintenta la misma parte en la siguiente vuelta.
      }
    }
  }
}
