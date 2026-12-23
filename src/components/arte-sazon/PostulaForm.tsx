'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import {
  ARTESAZON_CONTENT_TYPES,
  ARTESAZON_COUNTRIES,
  ARTESAZON_PROFILES,
  ARTESAZON_PROPOSAL_MAX,
  ARTESAZON_SOCIALS,
  ARTESAZON_UPLOAD,
  ARTESAZON_WHATSAPP_URL,
} from '@/lib/arte-sazon/config';
import {
  EMPTY_FIELDS,
  fileError,
  validateFields,
  validateFiles,
  type FieldErrors,
  type PostulaFields,
  type SocialKey,
} from '@/lib/arte-sazon/validation';
import { uploadResumable } from '@/lib/arte-sazon/uploader';

// Formulario de postulación de Arte Sazón TV.
// Los videos van del navegador directo a Google Drive (ver lib/arte-sazon/uploader.ts).

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

interface PickedFile {
  id: string;
  file: File;
  pct: number;
}

type Phase = 'idle' | 'starting' | 'uploading' | 'finishing' | 'done' | 'error';

const input =
  'w-full min-h-[50px] border-[1.5px] border-[#9a7a68] rounded-[12px] bg-white px-[14px] py-[11px] text-[16px] text-[#2B0E07] placeholder:text-[#8a6d5f] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#183595] aria-[invalid=true]:border-[#D90A10] aria-[invalid=true]:border-2 disabled:opacity-60';
const label = 'block font-bold mb-1.5';
const help = 'block text-[14.5px] mt-[5px] text-[#5c3a2c]';
const errorCls = 'block text-[14.5px] mt-[5px] text-[#B00008] font-bold';
const check =
  'w-5 h-5 flex-none accent-[#D90A10] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#183595]';

function mb(bytes: number): string {
  return bytes >= 1024 * 1024 * 1024
    ? `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
    : `${Math.max(0.1, bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function PostulaForm() {
  const uid = useId();
  const [fields, setFields] = useState<PostulaFields>(EMPTY_FIELDS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [overall, setOverall] = useState(0);
  const [notice, setNotice] = useState('');
  const [dragging, setDragging] = useState(false);
  const [hp, setHp] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const mountedAt = useRef(0);
  const utm = useRef({ source: '', medium: '', campaign: '' });
  const turnstileBox = useRef<HTMLDivElement>(null);
  const turnstileId = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const busy = phase === 'starting' || phase === 'uploading' || phase === 'finishing';

  useEffect(() => {
    mountedAt.current = Date.now();
    const q = new URLSearchParams(window.location.search);
    utm.current = {
      source: q.get('utm_source') ?? '',
      medium: q.get('utm_medium') ?? '',
      campaign: q.get('utm_campaign') ?? '',
    };
  }, []);

  // Advierte si intentan salir mientras se suben los videos.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const renderTurnstile = useCallback(() => {
    if (!TURNSTILE_SITE_KEY || !window.turnstile || !turnstileBox.current || turnstileId.current) return;
    turnstileId.current = window.turnstile.render(turnstileBox.current, {
      sitekey: TURNSTILE_SITE_KEY,
      language: 'es',
      callback: (t: string) => setTurnstileToken(t),
      'expired-callback': () => setTurnstileToken(''),
      'error-callback': () => setTurnstileToken(''),
    });
  }, []);

  useEffect(() => {
    renderTurnstile();
  }, [renderTurnstile]);

  function set<K extends keyof PostulaFields>(key: K, value: PostulaFields[K]) {
    setFields(f => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  }

  function setRed(key: SocialKey, value: string) {
    setFields(f => ({ ...f, redes: { ...f.redes, [key]: value } }));
    if (errors.redes) setErrors(e => ({ ...e, redes: undefined }));
  }

  function toggleTipo(tipo: string) {
    setFields(f => ({
      ...f,
      tipos: f.tipos.includes(tipo) ? f.tipos.filter(t => t !== tipo) : [...f.tipos, tipo],
    }));
    if (errors.tipos) setErrors(e => ({ ...e, tipos: undefined }));
  }

  function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list);
    const rejected: string[] = [];
    const next = [...files];
    for (const file of incoming) {
      const err = fileError(file);
      if (err) {
        rejected.push(`${file.name}: ${err}`);
        continue;
      }
      if (next.some(p => p.file.name === file.name && p.file.size === file.size)) continue;
      if (next.length >= ARTESAZON_UPLOAD.maxFiles) {
        rejected.push(`${file.name}: puedes subir hasta ${ARTESAZON_UPLOAD.maxFiles} videos.`);
        continue;
      }
      next.push({ id: `${file.name}-${file.size}-${file.lastModified}`, file, pct: 0 });
    }
    setFiles(next);
    setErrors(e => ({ ...e, videos: rejected.length ? rejected.join(' ') : undefined }));
    if (fileInput.current) fileInput.current.value = '';
  }

  function removeFile(id: string) {
    setFiles(prev => prev.filter(p => p.id !== id));
    setErrors(e => ({ ...e, videos: undefined }));
  }

  function focusFirstError(errs: FieldErrors) {
    const order: (keyof FieldErrors)[] = [
      'nombre', 'pais', 'ciudad', 'perfil', 'email', 'whatsapp', 'redes', 'tipos', 'videos',
      'enlace', 'propuesta', 'permisoVideos', 'datosPersonales',
    ];
    const first = order.find(k => errs[k]);
    if (!first) return;
    const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`);
    el?.focus();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const errs = validateFields(fields);
    const vErr = validateFiles(files.map(p => ({ name: p.file.name, size: p.file.size, type: p.file.type })));
    if (vErr) errs.videos = vErr;
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setNotice('Revisa los campos marcados en rojo.');
      focusFirstError(errs);
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setNotice('Completa la verificación de seguridad antes de enviar.');
      return;
    }

    setPhase('starting');
    setOverall(0);
    setNotice('Preparando el envío…');
    setFiles(prev => prev.map(p => ({ ...p, pct: 0 })));

    try {
      const init = await fetch('/api/arte-sazon/iniciar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields,
          files: files.map(p => ({ name: p.file.name, size: p.file.size, type: p.file.type })),
          utm: utm.current,
          turnstile: turnstileToken,
          _hp: hp,
          _t: Date.now() - mountedAt.current,
        }),
      });
      const data = await init.json().catch(() => ({}));
      if (!init.ok || !data.ok) {
        if (data.error === 'validation') {
          const serverErrs: FieldErrors = { ...(data.fields ?? {}) };
          if (data.videos) serverErrs.videos = data.videos;
          setErrors(serverErrs);
          focusFirstError(serverErrs);
        }
        throw new Error(data.error === 'rate' ? 'rate' : 'init');
      }

      setPhase('uploading');
      const totalBytes = files.reduce((s, p) => s + p.file.size, 0);
      const doneBytes = new Array(files.length).fill(0);
      let reconnecting = false;

      for (let i = 0; i < files.length; i++) {
        const picked = files[i];
        await uploadResumable(picked.file, data.uploads[i], '/api/arte-sazon/estado', ev => {
          if (ev.type === 'progress') {
            doneBytes[i] = ev.sent;
            const pct = Math.floor((ev.sent / ev.total) * 100);
            setFiles(prev => prev.map(p => (p.id === picked.id ? { ...p, pct } : p)));
            const all = Math.floor((doneBytes.reduce((s, b) => s + b, 0) / totalBytes) * 100);
            setOverall(all);
            if (reconnecting) reconnecting = false;
            setNotice(`Subiendo tus videos: ${all} %. No cierres esta página.`);
          } else if (ev.type === 'retrying') {
            reconnecting = true;
            setNotice('Se cortó la conexión. Reintentaremos desde donde quedó.');
          }
        });
      }

      setPhase('finishing');
      setNotice('Confirmando que tus videos llegaron completos…');
      let finished = false;
      for (let attempt = 0; attempt < 4 && !finished; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, 2500 * attempt));
        const res = await fetch('/api/arte-sazon/finalizar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: data.token }),
        });
        const fin = await res.json().catch(() => ({}));
        if (res.ok && fin.ok) finished = true;
        else if (res.status !== 409 && res.status < 500) break;
      }
      if (!finished) throw new Error('finalize');

      setPhase('done');
      setNotice('');
    } catch (err) {
      console.error(err);
      setPhase('error');
      setNotice(
        err instanceof Error && err.message === 'rate'
          ? 'Recibimos varios envíos desde tu conexión. Espera una hora e inténtalo de nuevo, o escríbenos por WhatsApp.'
          : 'No pudimos enviar tu contenido. Inténtalo de nuevo o escríbenos por WhatsApp.',
      );
      if (turnstileId.current) window.turnstile?.reset(turnstileId.current);
      setTurnstileToken('');
    }
  }

  if (phase === 'done') {
    return (
      <div role="status" className="mt-7 bg-white rounded-[18px] border-2 border-[#FCC516] p-6 md:p-8">
        <p className="font-[family-name:var(--font-fredoka)] font-semibold text-[26px] leading-tight text-[#D90A10]">
          ¡Recibimos tu contenido!
        </p>
        <p className="mt-2">
          El equipo de MIC la revisará y te escribirá si tu propuesta encaja con la programación.
        </p>
      </div>
    );
  }

  const err = (key: keyof FieldErrors) =>
    errors[key] ? (
      <span id={`${uid}-${key}-err`} className={errorCls}>
        {errors[key]}
      </span>
    ) : null;
  const describedBy = (key: keyof FieldErrors, extra?: string) =>
    [errors[key] ? `${uid}-${key}-err` : '', extra ?? ''].filter(Boolean).join(' ') || undefined;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid md:grid-cols-2 gap-5 mt-[26px]">
      {TURNSTILE_SITE_KEY && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onReady={renderTurnstile}
        />
      )}

      {/* Campo trampa: invisible para personas, los bots lo llenan */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor={`${uid}-web`}>No llenes este campo</label>
        <input id={`${uid}-web`} tabIndex={-1} autoComplete="off" value={hp} onChange={e => setHp(e.target.value)} />
      </div>

      <div className="md:col-span-2">
        <label className={label} htmlFor={`${uid}-nombre`}>Nombre y apellido</label>
        <input
          id={`${uid}-nombre`}
          data-field="nombre"
          className={input}
          autoComplete="name"
          maxLength={120}
          value={fields.nombre}
          onChange={e => set('nombre', e.target.value)}
          aria-invalid={!!errors.nombre}
          aria-describedby={describedBy('nombre')}
          disabled={busy}
          required
        />
        {err('nombre')}
      </div>

      <div>
        <label className={label} htmlFor={`${uid}-pais`}>País</label>
        <select
          id={`${uid}-pais`}
          data-field="pais"
          className={input}
          autoComplete="country-name"
          value={fields.pais}
          onChange={e => set('pais', e.target.value)}
          aria-invalid={!!errors.pais}
          aria-describedby={describedBy('pais')}
          disabled={busy}
          required
        >
          <option value="">Selecciona tu país</option>
          {ARTESAZON_COUNTRIES.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {err('pais')}
      </div>

      <div>
        <label className={label} htmlFor={`${uid}-ciudad`}>Ciudad</label>
        <input
          id={`${uid}-ciudad`}
          data-field="ciudad"
          className={input}
          autoComplete="address-level2"
          maxLength={80}
          value={fields.ciudad}
          onChange={e => set('ciudad', e.target.value)}
          aria-invalid={!!errors.ciudad}
          aria-describedby={describedBy('ciudad')}
          disabled={busy}
          required
        />
        {err('ciudad')}
      </div>

      <div className="md:col-span-2">
        <label className={label} htmlFor={`${uid}-perfil`}>Perfil</label>
        <select
          id={`${uid}-perfil`}
          data-field="perfil"
          className={input}
          value={fields.perfil}
          onChange={e => set('perfil', e.target.value)}
          aria-invalid={!!errors.perfil}
          aria-describedby={describedBy('perfil')}
          disabled={busy}
          required
        >
          <option value="">Selecciona tu perfil</option>
          {ARTESAZON_PROFILES.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {err('perfil')}
      </div>

      <div>
        <label className={label} htmlFor={`${uid}-email`}>Correo electrónico</label>
        <input
          id={`${uid}-email`}
          data-field="email"
          type="email"
          className={input}
          autoComplete="email"
          inputMode="email"
          maxLength={200}
          value={fields.email}
          onChange={e => set('email', e.target.value)}
          aria-invalid={!!errors.email}
          aria-describedby={describedBy('email')}
          disabled={busy}
          required
        />
        {err('email')}
      </div>

      <div>
        <label className={label} htmlFor={`${uid}-wa`}>WhatsApp</label>
        <input
          id={`${uid}-wa`}
          data-field="whatsapp"
          type="tel"
          className={input}
          autoComplete="tel"
          inputMode="tel"
          placeholder="+51 999 999 999"
          maxLength={24}
          value={fields.whatsapp}
          onChange={e => set('whatsapp', e.target.value)}
          aria-invalid={!!errors.whatsapp}
          aria-describedby={describedBy('whatsapp', `${uid}-wa-help`)}
          disabled={busy}
          required
        />
        <small id={`${uid}-wa-help`} className={help}>Incluye el código de país.</small>
        {err('whatsapp')}
      </div>

      <fieldset className="md:col-span-2" aria-describedby={describedBy('redes')}>
        <legend className={label}>Redes sociales (al menos una)</legend>
        <div className="grid sm:grid-cols-2 gap-3">
          {ARTESAZON_SOCIALS.map((s, i) => (
            <div key={s.key}>
              <label htmlFor={`${uid}-${s.key}`} className="sr-only">{s.label}</label>
              <input
                id={`${uid}-${s.key}`}
                data-field={i === 0 ? 'redes' : undefined}
                className={input}
                placeholder={s.label}
                maxLength={200}
                autoCapitalize="none"
                value={fields.redes[s.key]}
                onChange={e => setRed(s.key, e.target.value)}
                aria-invalid={!!errors.redes}
                disabled={busy}
              />
            </div>
          ))}
        </div>
        {err('redes')}
      </fieldset>

      <fieldset className="md:col-span-2" aria-describedby={describedBy('tipos')}>
        <legend className={label}>Tipo de contenido</legend>
        <div className="flex flex-wrap gap-2.5">
          {ARTESAZON_CONTENT_TYPES.map((t, i) => (
            <label
              key={t}
              className="flex gap-2 items-center bg-white border-[1.5px] border-[#9a7a68] rounded-[12px] px-[14px] py-2.5 cursor-pointer"
            >
              <input
                type="checkbox"
                data-field={i === 0 ? 'tipos' : undefined}
                className={check}
                checked={fields.tipos.includes(t)}
                onChange={() => toggleTipo(t)}
                disabled={busy}
              />
              {t}
            </label>
          ))}
        </div>
        {err('tipos')}
      </fieldset>

      <div className="md:col-span-2">
        <span className={label} id={`${uid}-videos-label`}>Sube tus videos</span>
        <div
          onDragOver={e => {
            e.preventDefault();
            if (!busy) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setDragging(false);
            if (!busy) addFiles(e.dataTransfer.files);
          }}
          className={`relative bg-white border-2 border-dashed rounded-[14px] px-[18px] py-[26px] text-center focus-within:outline-[3px] focus-within:outline-[#183595] ${
            dragging ? 'border-[#183595] bg-[#fff9ea]' : errors.videos ? 'border-[#B00008]' : 'border-[#D90A10]'
          }`}
        >
          <b className="block">Arrastra tus videos aquí</b>
          <span className="block">o elígelos desde tu celular o computadora</span>
          <input
            ref={fileInput}
            id={`${uid}-videos`}
            data-field="videos"
            type="file"
            accept="video/mp4,video/quicktime,.mp4,.mov"
            multiple
            className="sr-only"
            onChange={e => e.target.files && addFiles(e.target.files)}
            aria-labelledby={`${uid}-videos-label ${uid}-videos-btn`}
            aria-describedby={describedBy('videos', `${uid}-videos-help`)}
            aria-invalid={!!errors.videos}
            disabled={busy || files.length >= ARTESAZON_UPLOAD.maxFiles}
          />
          <label
            id={`${uid}-videos-btn`}
            htmlFor={`${uid}-videos`}
            className={`inline-flex items-center justify-center min-h-[52px] px-7 mt-3.5 rounded-[14px] bg-[#FCC516] text-[#2B0E07] font-bold ${
              busy || files.length >= ARTESAZON_UPLOAD.maxFiles ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-[#ffd23d]'
            }`}
          >
            Elegir videos
          </label>
        </div>
        <small id={`${uid}-videos-help`} className={help}>
          De 1 a 3 videos MP4 o MOV, de hasta 2 GB cada uno. Si usas el celular, conéctate a wifi.
        </small>
        {err('videos')}

        {files.length > 0 && (
          <ul className="mt-1">
            {files.map(p => (
              <li
                key={p.id}
                className="bg-white rounded-[12px] px-4 py-3.5 mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 items-center"
              >
                <div className="min-w-0">
                  <b className="block [overflow-wrap:anywhere]">{p.file.name}</b>
                  <span className="block text-[15px]">
                    {mb(p.file.size)}
                    {phase === 'uploading' || phase === 'finishing'
                      ? p.pct >= 100
                        ? ' · Listo'
                        : ` · Subiendo ${p.pct} %`
                      : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(p.id)}
                  disabled={busy}
                  aria-label={`Quitar ${p.file.name}`}
                  className="min-h-[44px] px-3 text-[#D90A10] font-bold underline disabled:opacity-40 disabled:no-underline focus-visible:outline-[3px] focus-visible:outline-[#183595]"
                >
                  Quitar
                </button>
                {busy && (
                  <progress
                    max={100}
                    value={p.pct}
                    aria-label={`Avance de la subida de ${p.file.name}`}
                    className="col-span-2 w-full h-3 accent-[#D90A10]"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="md:col-span-2">
        <label className={label} htmlFor={`${uid}-enlace`}>Enlace a más videos (opcional)</label>
        <input
          id={`${uid}-enlace`}
          data-field="enlace"
          type="url"
          inputMode="url"
          className={input}
          placeholder="https://"
          maxLength={500}
          value={fields.enlace}
          onChange={e => set('enlace', e.target.value)}
          aria-invalid={!!errors.enlace}
          aria-describedby={describedBy('enlace')}
          disabled={busy}
        />
        {err('enlace')}
      </div>

      <div className="md:col-span-2">
        <label className={label} htmlFor={`${uid}-propuesta`}>Cuéntanos tu propuesta</label>
        <textarea
          id={`${uid}-propuesta`}
          data-field="propuesta"
          className={`${input} min-h-[120px]`}
          maxLength={ARTESAZON_PROPOSAL_MAX}
          value={fields.propuesta}
          onChange={e => set('propuesta', e.target.value)}
          aria-invalid={!!errors.propuesta}
          aria-describedby={describedBy('propuesta', `${uid}-propuesta-help`)}
          disabled={busy}
          required
        />
        <small id={`${uid}-propuesta-help`} className={help}>
          Máximo {ARTESAZON_PROPOSAL_MAX} caracteres. Llevas {fields.propuesta.length}.
        </small>
        {err('propuesta')}
      </div>

      <div className="md:col-span-2">
        <label className="flex gap-3 items-start cursor-pointer">
          <input
            type="checkbox"
            data-field="permisoVideos"
            className={`${check} mt-1`}
            checked={fields.permisoVideos}
            onChange={e => set('permisoVideos', e.target.checked)}
            aria-invalid={!!errors.permisoVideos}
            aria-describedby={describedBy('permisoVideos')}
            disabled={busy}
            required
          />
          <span>
            Los videos son míos o tengo permiso para usarlos. Autorizo a MIC a guardarlos y revisarlos. No se emitirán
            hasta que firmemos un acuerdo.
          </span>
        </label>
        {err('permisoVideos')}
      </div>

      <div className="md:col-span-2">
        <label className="flex gap-3 items-start cursor-pointer">
          <input
            type="checkbox"
            data-field="datosPersonales"
            className={`${check} mt-1`}
            checked={fields.datosPersonales}
            onChange={e => set('datosPersonales', e.target.checked)}
            aria-invalid={!!errors.datosPersonales}
            aria-describedby={describedBy('datosPersonales')}
            disabled={busy}
            required
          />
          <span>
            Autorizo a MIC a tratar mis datos para evaluar mi postulación y contactarme, según la{' '}
            <Link href="/privacidad" target="_blank" className="text-[#183595] underline font-bold">
              Política de Privacidad
            </Link>
            .
          </span>
        </label>
        {err('datosPersonales')}
      </div>

      {TURNSTILE_SITE_KEY && <div ref={turnstileBox} className="md:col-span-2 min-h-[65px]" />}

      <div className="md:col-span-2">
        <p
          role="status"
          aria-live="polite"
          className={`min-h-[1.6em] mb-3 font-bold ${phase === 'error' ? 'text-[#B00008]' : 'text-[#2B0E07]'}`}
        >
          {notice}
        </p>
        {busy && phase === 'uploading' && (
          <progress
            max={100}
            value={overall}
            aria-label="Avance total de la subida"
            className="w-full h-3 mb-4 accent-[#D90A10]"
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-[14px] bg-[#D90A10] text-white text-[17px] font-bold hover:bg-[#b80008] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#183595]"
        >
          {busy ? (phase === 'uploading' ? `Subiendo ${overall} %…` : 'Enviando…') : 'Enviar contenido'}
        </button>
        {phase === 'error' && (
          <a
            href={ARTESAZON_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center mt-3 text-[#183595] font-bold underline"
          >
            Escribirnos por WhatsApp
          </a>
        )}
      </div>
    </form>
  );
}
