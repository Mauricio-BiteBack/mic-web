// Configuración de la convocatoria de Arte Sazón TV.
// Todos los límites de la subida de videos están aquí, en un solo lugar.

export const ARTESAZON_UPLOAD = {
  /** Cantidad mínima y máxima de videos por postulación. */
  minFiles: 1,
  maxFiles: 3,
  /** Peso máximo de cada video: 2 GB. */
  maxFileBytes: 2 * 1024 * 1024 * 1024,
  /** Formatos aceptados. */
  extensions: ['.mp4', '.mov'],
  mimeTypes: ['video/mp4', 'video/quicktime'],
  /** Tamaño de cada parte enviada a Google: 8 MB (múltiplo de 256 KB). */
  chunkBytes: 8 * 1024 * 1024,
  /** Reintentos por parte antes de dar la subida por fallida. */
  maxRetries: 8,
} as const;

/** Número de WhatsApp de la convocatoria (solo dígitos, con código de país). */
export const ARTESAZON_WHATSAPP_NUMBER = '51933090471';
export const ARTESAZON_WHATSAPP_URL = `https://wa.me/${ARTESAZON_WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Hola, quiero postular a Arte Sazón TV',
)}`;

/** Correo que recibe el aviso de cada postulación. */
export const ARTESAZON_NOTIFY_EMAIL = 'sales@mic.pe';

/** Máximo de caracteres de la propuesta. */
export const ARTESAZON_PROPOSAL_MAX = 600;

export const ARTESAZON_COUNTRIES = [
  'Argentina',
  'Bolivia',
  'Brasil',
  'Chile',
  'Colombia',
  'Costa Rica',
  'Cuba',
  'Ecuador',
  'El Salvador',
  'España',
  'Estados Unidos',
  'Guatemala',
  'Honduras',
  'México',
  'Nicaragua',
  'Panamá',
  'Paraguay',
  'Perú',
  'Puerto Rico',
  'República Dominicana',
  'Uruguay',
  'Venezuela',
  'Otro',
] as const;

export const ARTESAZON_PROFILES = ['Chef', 'Cocinero o cocinera', 'Influencer', 'Creador de contenido'] as const;

export const ARTESAZON_CONTENT_TYPES = [
  'Recetas',
  'Pastelería',
  'Entrevistas',
  'Entretenimiento gastronómico',
  'Otro',
] as const;

export const ARTESAZON_SOCIALS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
] as const;

/** Devuelve el tipo de video según la extensión, o null si no es MP4 ni MOV. */
export function videoMimeFromName(name: string): string | null {
  const lower = name.toLowerCase();
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  return null;
}
