// Reglas del formulario de postulación. Se usan igual en el navegador y en el servidor.

import {
  ARTESAZON_CONTENT_TYPES,
  ARTESAZON_COUNTRIES,
  ARTESAZON_PROFILES,
  ARTESAZON_PROPOSAL_MAX,
  ARTESAZON_SOCIALS,
  ARTESAZON_UPLOAD,
  videoMimeFromName,
} from './config';

export type SocialKey = (typeof ARTESAZON_SOCIALS)[number]['key'];

export interface PostulaFields {
  nombre: string;
  pais: string;
  ciudad: string;
  perfil: string;
  email: string;
  whatsapp: string;
  redes: Record<SocialKey, string>;
  tipos: string[];
  enlace: string;
  propuesta: string;
  permisoVideos: boolean;
  datosPersonales: boolean;
}

export interface FileInfo {
  name: string;
  size: number;
  type: string;
}

export type FieldErrors = Partial<Record<keyof PostulaFields | 'videos', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+\d[\d\s-]{6,18}\d$/;
const HANDLE_RE = /^@?[\w.\-]{1,60}$/;

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Acepta un usuario (@nombre) o un enlace http/https. */
export function isValidSocial(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.length > 200) return false;
  return HANDLE_RE.test(v) || isHttpUrl(v);
}

/** Mensaje de error para un archivo, o null si es válido. */
export function fileError(file: FileInfo): string | null {
  if (!videoMimeFromName(file.name)) return 'Este archivo no es MP4 ni MOV.';
  if (file.size > ARTESAZON_UPLOAD.maxFileBytes) return 'Este video pesa más de 2 GB. Sube una versión más liviana.';
  if (file.size <= 0) return 'Este archivo está vacío.';
  return null;
}

export function validateFields(f: PostulaFields): FieldErrors {
  const e: FieldErrors = {};
  const nombre = f.nombre.trim();
  if (nombre.length < 3) e.nombre = 'Escribe tu nombre y apellido.';
  else if (nombre.length > 120) e.nombre = 'El nombre es demasiado largo (máximo 120 caracteres).';

  if (!(ARTESAZON_COUNTRIES as readonly string[]).includes(f.pais)) e.pais = 'Elige tu país de la lista.';

  const ciudad = f.ciudad.trim();
  if (ciudad.length < 2) e.ciudad = 'Escribe tu ciudad.';
  else if (ciudad.length > 80) e.ciudad = 'La ciudad es demasiado larga (máximo 80 caracteres).';

  if (!(ARTESAZON_PROFILES as readonly string[]).includes(f.perfil)) e.perfil = 'Elige tu perfil de la lista.';

  const email = f.email.trim();
  if (!email) e.email = 'Escribe tu correo electrónico.';
  else if (!EMAIL_RE.test(email) || email.length > 200) e.email = 'Revisa tu correo. Debe ser como nombre@correo.com.';

  const wa = f.whatsapp.trim();
  if (!wa) e.whatsapp = 'Escribe tu número de WhatsApp.';
  else if (!PHONE_RE.test(wa)) e.whatsapp = 'Empieza con + y el código de país, por ejemplo +51 999 999 999.';

  const redes = Object.values(f.redes).map(v => v.trim());
  if (redes.every(v => !v)) e.redes = 'Escribe al menos una red social.';
  else if (!Object.values(f.redes).every(isValidSocial))
    e.redes = 'Escribe tu usuario (por ejemplo @micocina) o el enlace completo con https://.';

  const tipos = f.tipos.filter(t => (ARTESAZON_CONTENT_TYPES as readonly string[]).includes(t));
  if (tipos.length === 0 || tipos.length !== f.tipos.length) e.tipos = 'Marca al menos un tipo de contenido.';

  const enlace = f.enlace.trim();
  if (enlace && (!isHttpUrl(enlace) || enlace.length > 500))
    e.enlace = 'El enlace debe empezar con http:// o https://.';

  const propuesta = f.propuesta.trim();
  if (!propuesta) e.propuesta = 'Cuéntanos tu propuesta.';
  else if (propuesta.length > ARTESAZON_PROPOSAL_MAX)
    e.propuesta = `Tu propuesta tiene ${propuesta.length} caracteres. Acórtala a ${ARTESAZON_PROPOSAL_MAX}.`;

  if (f.permisoVideos !== true) e.permisoVideos = 'Marca esta casilla para enviar tus videos.';
  if (f.datosPersonales !== true) e.datosPersonales = 'Marca esta casilla para que podamos evaluar tu postulación.';
  return e;
}

export function validateFiles(files: FileInfo[]): string | null {
  if (files.length < ARTESAZON_UPLOAD.minFiles) return 'Sube al menos un video.';
  if (files.length > ARTESAZON_UPLOAD.maxFiles) return `Puedes subir hasta ${ARTESAZON_UPLOAD.maxFiles} videos.`;
  for (const f of files) {
    const err = fileError(f);
    if (err) return `${f.name}: ${err}`;
  }
  return null;
}

export const EMPTY_FIELDS: PostulaFields = {
  nombre: '',
  pais: '',
  ciudad: '',
  perfil: '',
  email: '',
  whatsapp: '',
  redes: { instagram: '', tiktok: '', facebook: '', youtube: '' },
  tipos: [],
  enlace: '',
  propuesta: '',
  permisoVideos: false,
  datosPersonales: false,
};
