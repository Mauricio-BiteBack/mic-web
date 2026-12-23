'use client';

// TEMPORAL: página técnica para probar la subida de un video grande a Drive.
// No está enlazada en ningún lugar, no se indexa y se borra antes de publicar.

import { useRef, useState } from 'react';
import { uploadResumable } from '@/lib/arte-sazon/uploader';

function mb(bytes: number) {
  return (bytes / 1024 / 1024).toFixed(1);
}

export default function PruebaSubidaPage() {
  const [key, setKey] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [pct, setPct] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const started = useRef(0);

  const add = (line: string) =>
    setLog(l => [...l, `${new Date().toLocaleTimeString('es-PE')}  ${line}`]);

  async function run() {
    if (!file) return;
    setBusy(true);
    setPct(0);
    setLog([]);
    add(`Archivo: ${file.name} · ${mb(file.size)} MB`);
    try {
      const init = await fetch('/api/arte-sazon/prueba', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, name: file.name, size: file.size }),
      }).then(r => r.json());
      if (!init.ok) {
        add(`No se pudo abrir la sesión: ${init.error ?? 'error'}`);
        return;
      }
      add('Sesión de subida abierta en Drive.');
      started.current = Date.now();

      let lastLogged = -10;
      await uploadResumable(
        file,
        { uploadUrl: init.uploadUrl, statusToken: init.statusToken },
        '/api/arte-sazon/estado',
        e => {
          if (e.type === 'progress') {
            const p = Math.floor((e.sent / e.total) * 100);
            setPct(p);
            if (p >= lastLogged + 10) {
              lastLogged = p;
              add(`${p} % (${mb(e.sent)} MB)`);
            }
          } else if (e.type === 'retrying') {
            add(`Se cortó la conexión. Reintento ${e.attempt}…`);
          } else {
            add(`Retomando desde ${mb(e.from)} MB.`);
          }
        },
      );
      const secs = ((Date.now() - started.current) / 1000).toFixed(0);
      add(`Google confirmó la subida en ${secs} s. Verificando en la carpeta…`);

      const check = await fetch('/api/arte-sazon/prueba/verificar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderToken: init.folderToken }),
      }).then(r => r.json());
      if (!check.ok) {
        add(`No se pudo verificar: ${check.error ?? 'error'}`);
        return;
      }
      for (const f of check.files as { name: string; size: number }[]) {
        const same = f.size === file.size;
        add(`En Drive: ${f.name} · ${f.size} bytes ${same ? '✅ peso exacto' : `❌ esperado ${file.size}`}`);
      }
      if (check.files.length === 0) add('❌ La carpeta está vacía.');
    } catch (err) {
      add(`❌ Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="max-w-[640px] mx-auto px-6 py-16 font-sans text-[#0a1133]">
      <meta name="robots" content="noindex, nofollow" />
      <h1 className="text-2xl font-bold mb-2">Prueba de subida a Drive</h1>
      <p className="text-sm text-[#6a7196] mb-8">
        Página técnica temporal. Sube un video MP4 o MOV de más de 100 MB.
      </p>

      <label className="block text-sm font-semibold mb-1" htmlFor="key">
        Clave de prueba
      </label>
      <input
        id="key"
        type="password"
        value={key}
        onChange={e => setKey(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-5"
      />

      <label className="block text-sm font-semibold mb-1" htmlFor="file">
        Video
      </label>
      <input
        id="file"
        type="file"
        accept="video/mp4,video/quicktime,.mp4,.mov"
        onChange={e => setFile(e.target.files?.[0] ?? null)}
        className="block mb-6"
      />

      <button
        onClick={run}
        disabled={!file || !key || busy}
        className="px-6 py-3 rounded-lg bg-[#D90A10] text-white font-bold disabled:opacity-50"
      >
        {busy ? `Subiendo… ${pct} %` : 'Subir video de prueba'}
      </button>

      <div className="h-3 bg-gray-200 rounded-full mt-6 overflow-hidden">
        <div className="h-full bg-[#D90A10] transition-all" style={{ width: `${pct}%` }} />
      </div>

      <pre className="mt-6 bg-[#f6f7fb] rounded-lg p-4 text-xs whitespace-pre-wrap min-h-[120px]">
        {log.join('\n')}
      </pre>
    </main>
  );
}
