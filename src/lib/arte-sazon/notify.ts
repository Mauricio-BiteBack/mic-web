import 'server-only';
import { Resend } from 'resend';
import { ARTESAZON_NOTIFY_EMAIL } from './config';

// Correos de la convocatoria. Usa el mismo sistema que el formulario de contacto (Resend).

const FROM = 'MIC Web <noreply@mic.pe>';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function client() {
  return new Resend(process.env.RESEND_API_KEY || 'placeholder');
}

export interface PostulacionResumen {
  codigo: string;
  nombre: string;
  pais: string;
  ciudad: string;
  perfil: string;
  email: string;
  whatsapp: string;
  redes: { label: string; value: string }[];
  tipos: string[];
  enlace: string;
  propuesta: string;
  videos: { name: string; size: number }[];
  utm: string;
  carpeta: string;
}

function mb(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export async function sendPostulacionEmail(p: PostulacionResumen) {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#6a7196;width:170px;vertical-align:top">${esc(label)}</td><td style="padding:6px 0">${value}</td></tr>`;

  const html = `
  <div style="font-family:sans-serif;max-width:640px;margin:0 auto;color:#2b0e07">
    <div style="background:#2b0e07;padding:24px 32px;border-radius:12px 12px 0 0;border-bottom:6px solid #fcc516">
      <h1 style="color:#fff;margin:0;font-size:20px">Nueva postulación · Arte Sazón TV</h1>
    </div>
    <div style="border:1px solid #e5e7eb;border-top:none;padding:28px 32px;border-radius:0 0 12px 12px">
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${row('Código', esc(p.codigo))}
        ${row('Nombre', `<strong>${esc(p.nombre)}</strong>`)}
        ${row('País / ciudad', `${esc(p.pais)} · ${esc(p.ciudad)}`)}
        ${row('Perfil', esc(p.perfil))}
        ${row('Correo', `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`)}
        ${row('WhatsApp', esc(p.whatsapp))}
        ${row('Redes', p.redes.map(r => `${esc(r.label)}: ${esc(r.value)}`).join('<br>'))}
        ${row('Tipo de contenido', esc(p.tipos.join(', ')))}
        ${row('Videos', p.videos.map(v => `${esc(v.name)} (${mb(v.size)})`).join('<br>'))}
        ${row('Enlace a más videos', p.enlace ? esc(p.enlace) : '—')}
        ${row('Origen', esc(p.utm || 'directo'))}
      </table>
      <p style="margin:20px 0 6px"><strong>Propuesta</strong></p>
      <p style="background:#fef3df;padding:12px;border-radius:8px;margin:0;white-space:pre-wrap">${esc(p.propuesta)}</p>
      <p style="margin:24px 0 0">
        <a href="${esc(p.carpeta)}" style="display:inline-block;background:#d90a10;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Abrir carpeta en Drive</a>
      </p>
      <p style="font-size:12px;color:#6a7196;margin:24px 0 0">Enviado desde mic.pe/arteysazon/postula · ${new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })}</p>
    </div>
  </div>`;

  const { error } = await client().emails.send({
    from: FROM,
    to: [ARTESAZON_NOTIFY_EMAIL],
    replyTo: p.email,
    subject: `Postulación Arte Sazón TV: ${p.nombre} (${p.pais})`,
    html,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

/**
 * Aviso interno cuando falla la conexión con Google, para que no se pierdan
 * postulaciones sin que nadie lo note. Nunca lanza error.
 */
export async function sendFailureAlert(stage: string, detail: string, contacto?: { nombre?: string; email?: string }) {
  try {
    await client().emails.send({
      from: FROM,
      to: [ARTESAZON_NOTIFY_EMAIL],
      subject: `⚠️ Falla en postulaciones Arte Sazón TV (${stage})`,
      html: `<div style="font-family:sans-serif;color:#2b0e07">
        <p>La web no pudo completar una postulación de Arte Sazón TV.</p>
        <p><strong>Paso:</strong> ${esc(stage)}<br><strong>Detalle técnico:</strong> ${esc(detail.slice(0, 500))}</p>
        ${contacto?.nombre || contacto?.email ? `<p><strong>Postulante:</strong> ${esc(contacto.nombre ?? '')} ${esc(contacto.email ?? '')}</p>` : ''}
        <p>Revisa la conexión con Google en Vercel. Si se repite, la persona puede no haber podido postular.</p>
      </div>`,
    });
  } catch (err) {
    console.error('[arte-sazon] no se pudo enviar el aviso de falla', err);
  }
}
